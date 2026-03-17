import bcrypt from 'bcryptjs';

const hash = '$2a$10$mC7GdB9zLGPvE9G.M2zWouWvWvWvWvWvWvWvWvWvWvWvWvWvWvWvW';
const isMatch = bcrypt.compareSync('admin123', hash);
console.log('Match:', isMatch);
