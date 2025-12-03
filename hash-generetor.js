const bcrypt = require('bcrypt');

const sifreler = ['1234', '2345', '3456', '1212', '2323', '5555','5454'];

(async () => {
  for (let sifre of sifreler) {
    const hash = await bcrypt.hash(sifre, 10);
    console.log(`Şifre: ${sifre} => Hash: ${hash}`);
  }
})();