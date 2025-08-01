const supabase = supabase.createClient(
  'https://dcgvktohuxgcpevjyfvg.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRjZ3ZrdG9odXhnY3Bldmp5ZnZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQwNTE2NTAsImV4cCI6MjA2OTYyNzY1MH0.QFJ-3GGTQvGfmDTerdDMEuk1M0kVlXiPhGIYW5giL1k'
);

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password
  });
  
  if (error) {
    alert('Login gagal: ' + error.message);
    return;
  }
  
  window.location.href = 'index.html';
});

// Redirect jika sudah login
supabase.auth.getSession().then(({ data: { session } }) => {
  if (session) window.location.href = 'index.html';
});