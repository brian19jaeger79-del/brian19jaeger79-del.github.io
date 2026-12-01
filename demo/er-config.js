// Gemeinsame Einstellung für alle Escape Rooms auf GitHub Pages:
// Adresse des Google Apps Script (Web-App-URL, endet auf /exec). Anderswo (Netlify) bleibt alles wie bisher (/api).
window.ER_API = location.hostname.endsWith("github.io")
  ? "https://script.google.com/macros/s/AKfycbyW2AUqQaOUYNukqbZRJ2twrAwBbTyzFmUTBi3DvuWqcy3OeU6_U5TIUXd42b-YMJq4/exec"
  : "";
