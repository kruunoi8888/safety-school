import bcrypt from 'bcryptjs';

const hash = '$2b$10$1zfIrln7Oyq96eUM7OUIGOiwy37AYb9vxEVliMDGiIsXxbJ8hmZCW';
const isMatch = bcrypt.compareSync('admin123', hash);
console.log('Match:', isMatch);
