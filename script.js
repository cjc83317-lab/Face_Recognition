// Global variables for camera streams
let enrollStream = null;
let attendanceStream = null;
let capturedEnrollImage = null;

// Tab switching functionality
function switchTab(tabName) {
    // Hide all tab contents
    const tabContents = document.querySelectorAll('.tab-content');
    tabContents.forEach(content => {
        content.classList.remove('active');
    });

    // Remove active class from all tabs
    const tabs = document.querySelectorAll('.tab');
    tabs.forEach(tab => {
        tab.classList.remove('active');
    });

    // Show selected tab content
    document.getElementById(tabName).classList.add('active');

    // Add active class to clicked tab
    event.target.classList.add('active');

    // Load data based on tab
    if (tabName === 'records') {
        loadAttendanceRecords();
    } else if (tabName === 'alerts') {
        loadSecurityAlerts();
    } else if (tabName === 'enrollment') {
        updateEnrolledList();
    } else if (tabName === 'attendance') {
        updateAttendanceStats();
    }
}

// Enrollment Camera Functions
function startEnrollCamera() {
    navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
        .then(stream => {
            enrollStream = stream;
            const video = document.getElementById('enrollVideo');
            video.srcObject = stream;
            video.style.display = 'block';
            document.getElementById('enrollPreview').style.display = 'none';
            showEnrollStatus('Camera started successfully', 'success');
        })
        .catch(err => {
            showEnrollStatus('Error: Camera access denied or unavailable', 'error');
            console.error('Camera error:', err);
        });
}

function captureEnrollFace() {
    const video = document.getElementById('enrollVideo');
    const canvas = document.getElementById('enrollCanvas');
    const preview = document.getElementById('enrollPreview');

    if (!video.srcObject) {
        showEnrollStatus('Please start the camera first', 'error');
        return;
    }

    // Set canvas dimensions to video dimensions
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw video frame to canvas
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Get image data
    capturedEnrollImage = canvas.toDataURL('image/jpeg');

    // Show preview
    preview.src = capturedEnrollImage;
    preview.style.display = 'block';
    video.style.display = 'none';

    showEnrollStatus('Face captured successfully! You can now save enrollment.', 'success');
}

function stopEnrollCamera() {
    if (enrollStream) {
        enrollStream.getTracks().forEach(track => track.stop());
        enrollStream = null;
        document.getElementById('enrollVideo').srcObject = null;
        showEnrollStatus('Camera stopped', 'info');
    }
}

function showEnrollStatus(message, type) {
    const statusDiv = document.getElementById('enrollStatus');
    statusDiv.textContent = message;
    statusDiv.style.display = 'block';
    statusDiv.style.background = type === 'success' ? '#d4edda' : 
                                 type === 'error' ? '#f8d7da' : '#d1ecf1';
    statusDiv.style.color = type === 'success' ? '#155724' : 
                           type === 'error' ? '#721c24' : '#0c5460';
    statusDiv.style.padding = '15px';
    statusDiv.style.borderRadius = '8px';
    statusDiv.style.marginTop = '15px';
}

// Save Enrollment
function saveEnrollment() {
    const firstName = document.getElementById('firstName').value.trim();
    const lastName = document.getElementById('lastName').value.trim();
    const middleInitial = document.getElementById('middleInitial').value.trim();
    const gender = document.querySelector('input[name="gender"]:checked');

    // Validation
    if (!firstName || !lastName) {
        alert('Please enter First Name and Last Name');
        return;
    }

    if (!gender) {
        alert('Please select a gender');
        return;
    }

    if (!capturedEnrollImage) {
        alert('Please capture a face photo first');
        return;
    }

    // Insert into database
    const student = insertStudent(
        firstName,
        lastName,
        middleInitial,
        gender.value,
        capturedEnrollImage
    );

    if (student) {
        alert(`✅ Enrollment Successful!\n\nName: ${firstName} ${lastName}\nID: ${student.id}\nGender: ${gender.value}`);

        // Reset form
        document.getElementById('enrollmentForm').reset();
        capturedEnrollImage = null;
        document.getElementById('enrollPreview').style.display = 'none';
        document.getElementById('enrollVideo').style.display = 'block';
        stopEnrollCamera();

        // Update enrolled list
        updateEnrolledList();
    } else {
        alert('❌ Error saving enrollment. Please try again.');
    }
}

// Update enrolled students list
function updateEnrolledList() {
    const students = getAllStudents();
    const listDiv = document.getElementById('enrolledList');
    const totalSpan = document.getElementById('totalEnrolled');

    totalSpan.textContent = students.length;

    if (students.length === 0) {
        listDiv.innerHTML = '<p style="text-align: center; color: #999; padding: 20px;">No students enrolled yet</p>';
        return;
    }

    listDiv.innerHTML = students.map(student => `
        <div class="enrolled-item">
            <div>
                <strong>${student.first_name} ${student.middle_initial ? student.middle_initial + '.' : ''} ${student.last_name}</strong>
                <br>
                <small>ID: ${student.id} | ${student.gender}</small>
            </div>
            <span style="color: #28a745; font-weight: bold;">✓ Enrolled</span>
        </div>
    `).join('');
}

// Attendance Camera Functions
function startAttendanceCamera() {
    navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } })
        .then(stream => {
            attendanceStream = stream;
            const video = document.getElementById('attendanceVideo');
            video.srcObject = stream;
            updateAttendanceStats();
        })
        .catch(err => {
            alert('Error: Camera access denied or unavailable');
            console.error('Camera error:', err);
        });
}

function stopAttendanceCamera() {
    if (attendanceStream) {
        attendanceStream.getTracks().forEach(track => track.stop());
        attendanceStream = null;
        document.getElementById('attendanceVideo').srcObject = null;
    }
}

// Face Recognition
function recognizeFace() {
    const video = document.getElementById('attendanceVideo');
    const canvas = document.getElementById('attendanceCanvas');
    const overlay = document.getElementById('recognitionOverlay');

    if (!video.srcObject) {
        alert('Please start the camera first');
        return;
    }

    // Capture current frame
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const capturedImage = canvas.toDataURL('image/jpeg');

    // Show processing message
    overlay.innerHTML = '<div class="recognition-result" style="background: rgba(102, 126, 234, 0.95);">🔍 Processing...</div>';

    // Simulate processing delay
    setTimeout(() => {
        // Try to recognize face
        const recognizedStudent = recognizeFaceFromDatabase(capturedImage);

        if (recognizedStudent) {
            // Known face - mark attendance
            const fullName = `${recognizedStudent.first_name} ${recognizedStudent.middle_initial ? recognizedStudent.middle_initial + '.' : ''} ${recognizedStudent.last_name}`;
            
            // Check if already marked present today
            const todayAttendance = getTodayAttendance();
            const alreadyPresent = todayAttendance.some(record => record.student_id === recognizedStudent.id);

            if (alreadyPresent) {
                overlay.innerHTML = `
                    <div class="recognition-result" style="background: rgba(255, 193, 7, 0.95);">
                        ⚠️ ${fullName}<br>
                        <small>Already marked present today</small>
                    </div>
                `;
            } else {
                insertAttendance(recognizedStudent.id, fullName, 'PRESENT');
                
                overlay.innerHTML = `
                    <div class="recognition-result success">
                        ✅ ${fullName}<br>
                        <small>Attendance Marked: PRESENT</small>
                    </div>
                `;
                
                updateAttendanceStats();
            }
        } else {
            // Unknown face - send security alert
            insertSecurityAlert('Unknown person detected attempting attendance', capturedImage);
            
            overlay.innerHTML = `
                <div class="recognition-result alert">
                    🚨 UNKNOWN FACE DETECTED<br>
                    <small>Security has been alerted</small>
                </div>
            `;
        }

        // Clear overlay after 3 seconds
        setTimeout(() => {
            overlay.innerHTML = '';
        }, 3000);
    }, 1500);
}

// Update attendance statistics
function updateAttendanceStats() {
    const students = getAllStudents();
    const todayAttendance = getTodayAttendance();
    
    document.getElementById('totalRegistered').textContent = students.length;
    document.getElementById('presentCount').textContent = todayAttendance.length;

    // Update recent attendance list
    const recentDiv = document.getElementById('recentAttendance');
    const recentAttendance = getAllAttendance().slice(0, 10);

    if (recentAttendance.length === 0) {
        recentDiv.innerHTML = '<p style="text-align: center; color: #999; padding: 20px;">No attendance records yet</p>';
        return;
    }

    recentDiv.innerHTML = '<h4 style="margin-bottom: 15px; color: #1e3c72;">Recent Check-ins</h4>' +
        recentAttendance.map(record => `
            <div class="attendance-record present">
                <h4>${record.student_name}</h4>
                <p>⏰ ${record.timestamp}</p>
                <p style="color: #28a745; font-weight: 600;">✓ ${record.status}</p>
            </div>
        `).join('');
}

// Load attendance records table
function loadAttendanceRecords() {
    const records = getAllAttendance();
    const tbody = document.getElementById('recordsBody');

    if (records.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align: center; padding: 40px; color: #999;">No attendance records found</td></tr>';
        return;
    }

    tbody.innerHTML = records.map(record => `
        <tr>
            <td>${record.id}</td>
            <td>${record.student_name}</td>
            <td>${record.timestamp}</td>
            <td><span class="status-badge status-present">${record.status}</span></td>
        </tr>
    `).join('');
}

// Load security alerts
function loadSecurityAlerts() {
    const alerts = getAllAlerts();
    const alertsDiv = document.getElementById('alertsList');

    if (alerts.length === 0) {
        alertsDiv.innerHTML = '<p style="text-align: center; color: #999; padding: 40px; font-size: 1.2em;">✅ No security alerts - All clear!</p>';
        return;
    }

    alertsDiv.innerHTML = alerts.map(alert => `
        <div class="alert-card">
            <h3>🚨 Security Alert #${alert.id}</h3>
            <img src="${alert.image_data}" alt="Unknown face detected">
            <p><strong>Message:</strong> ${alert.message}</p>
            <p><strong>Time:</strong> ${alert.timestamp}</p>
            <p><strong>Status:</strong> ${alert.status}</p>
        </div>
    `).join('');
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    updateEnrolledList();
    updateAttendanceStats();
    
    console.log('✅ Face Recognition Attendance System Initialized');
    console.log('📊 Database ready with SQL-like operations');
});