(function () {
  const iterations = 120000;

  function hex(bytes) {
    return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  }

  function bytes(value) {
    return new Uint8Array(value.match(/.{2}/g).map(pair => parseInt(pair, 16)));
  }

  async function derive(password, salt, count) {
    if (!window.crypto?.subtle || !window.crypto.getRandomValues) {
      throw new Error("Secure browser password hashing is unavailable. Open this demo in a modern browser.");
    }
    const key = await window.crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      { name: "PBKDF2" },
      false,
      ["deriveBits"]
    );
    return new Uint8Array(await window.crypto.subtle.deriveBits(
      { name: "PBKDF2", salt, iterations: count, hash: "SHA-256" },
      key,
      256
    ));
  }

  async function hashPassword(password) {
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const digest = await derive(password, salt, iterations);
    return `pbkdf2$${iterations}$${hex(salt)}$${hex(digest)}`;
  }

  async function verifyPassword(password, stored) {
    const [algorithm, countValue, saltValue, expected] = String(stored || "").split("$");
    if (algorithm !== "pbkdf2" || !countValue || !saltValue || !expected) return false;
    const result = await derive(password, bytes(saltValue), Number(countValue));
    const actual = hex(result);
    if (actual.length !== expected.length) return false;
    let difference = 0;
    for (let index = 0; index < actual.length; index += 1) {
      difference |= actual.charCodeAt(index) ^ expected.charCodeAt(index);
    }
    return difference === 0;
  }

  async function seedDemoUsers() {
    if (!window.ERPApp) throw new Error("Shared ERP services have not loaded.");
    const current = window.ERPApp.getUsers();
    const samples = [
      { id: "USER-DEMO-ADMIN", name: "Mehedi Hasan", email: "admin@estate.demo", role: "Admin", password: "admin123" },
      { id: "USER-DEMO-PM", name: "Samira Rahman", email: "pm@estate.demo", role: "Project Manager", password: "demo1234" },
      { id: "USER-DEMO-PROC", name: "Fatima Ahmed", email: "procurement@estate.demo", role: "Procurement", password: "demo1234" },
      { id: "USER-DEMO-ARCH", name: "Rafiq Ahmed", email: "architect@estate.demo", role: "Architect", password: "demo1234" },
      { id: "USER-DEMO-MGMT", name: "Nadia Karim", email: "management@estate.demo", role: "Management", password: "demo1234" }
    ];
    const users = [...current];
    for (const sample of samples) {
      if (users.some(user => user.email.toLowerCase() === sample.email)) continue;
      users.push({
        id: sample.id,
        name: sample.name,
        email: sample.email,
        role: sample.role,
        passwordHash: await hashPassword(sample.password),
        createdAt: new Date().toISOString(),
        status: "Active"
      });
    }
    if (users.length !== current.length) window.ERPApp.saveUsers(users);
    return users;
  }

  window.ERPAuth = { hashPassword, verifyPassword, seedDemoUsers };
})();
