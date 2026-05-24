// Check if user is already logged in
if (window.location.pathname.includes('login.html') || window.location.pathname.includes('register.html')) {
    Utils.redirectIfAuth();
  }
  
  // Login Form Handler
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      const loginBtn = document.getElementById('loginBtn');
      const originalText = Utils.showLoading(loginBtn);
      
      try {
        const data = await API.post(API_CONFIG.ENDPOINTS.LOGIN, {
          email,
          password
        });
        
        // Save token and user
        Utils.saveToken(data.token);
        Utils.saveUser(data);
        
        Utils.showAlert('Login successful!', 'success');
        
        // Redirect to dashboard
        setTimeout(() => {
          window.location.href = '/dashboard.html';
        }, 1000);
        
      } catch (error) {
        Utils.showAlert(error.message || 'Login failed', 'error');
        Utils.hideLoading(loginBtn, originalText);
      }
    });
  }
  
  // Register Form Handler
  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const password = document.getElementById('password').value;
      const confirmPassword = document.getElementById('confirmPassword').value;
      
      if (password !== confirmPassword) {
        Utils.showAlert('Passwords do not match!', 'error');
        return;
      }
      
      const registerBtn = document.getElementById('registerBtn');
      const originalText = Utils.showLoading(registerBtn);
      
      const formData = {
        name: document.getElementById('name').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        bloodGroup: document.getElementById('bloodGroup').value,
        role: document.getElementById('role').value,
        password: password
      };
      
      try {
        const data = await API.post(API_CONFIG.ENDPOINTS.REGISTER, formData);
        
        // Save token and user
        Utils.saveToken(data.token);
        Utils.saveUser(data);
        
        Utils.showAlert('Registration successful!', 'success');
        
        // Redirect to dashboard
        setTimeout(() => {
          window.location.href = '/dashboard.html';
        }, 1000);
        
      } catch (error) {
        Utils.showAlert(error.message || 'Registration failed', 'error');
        Utils.hideLoading(registerBtn, originalText);
      }
    });
  }
  
  // Logout function
  function logout() {
    Utils.removeToken();
    Utils.showAlert('Logged out successfully', 'info');
    window.location.href = '/index.html';
  }