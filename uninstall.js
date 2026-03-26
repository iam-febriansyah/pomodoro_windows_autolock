const Service = require('node-windows').Service;
const path = require('path');

// Pastikan "name" di bawah ini SAMA PERSIS dengan yang ada di install.js
const svc = new Service({
  name: 'NodeAutoLockDinamis',
  script: path.join(__dirname, 'app.js')
});

// Listener ketika proses uninstall selesai
svc.on('uninstall', function() {
  console.log('--------------------------------------------------');
  console.log('Service "NodeAutoLockDinamis" berhasil dihapus!');
  console.log('Sistem tidak akan mengunci otomatis lagi.');
  console.log('--------------------------------------------------');
});

// Menjalankan proses penghapusan
svc.uninstall();