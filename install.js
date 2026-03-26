const Service = require('node-windows').Service;
const path = require('path');

const svc = new Service({
  name: 'NodeAutoLockDinamis',
  description: 'Auto lock Windows dengan durasi dinamis dari config.json',
  script: path.join(__dirname, 'app.js')
});

svc.on('install', function() {
  svc.start();
  console.log('Service terinstall! Cek di Services.msc');
});

svc.install();