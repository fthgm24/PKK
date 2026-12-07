-- Migration: tambah role Pengusaha + akun demo pengusaha
-- Jalankan sekali pada database yang sudah berisi data.
USE pkk;

ALTER TABLE users
  MODIFY COLUMN role ENUM('Administrator', 'Manager Keuangan', 'Staff Booth', 'Pengguna', 'Pengusaha') DEFAULT 'Administrator';

UPDATE users SET role = 'Pengguna' WHERE role = 'Staff Booth';

ALTER TABLE users
  MODIFY COLUMN role ENUM('Administrator', 'Manager Keuangan', 'Pengguna', 'Pengusaha') DEFAULT 'Administrator';

INSERT INTO users (name, email, password, role, business_name)
SELECT 'Pengusaha Demo', 'pengusaha@sistemkeuangan.id',
       '$2y$10$PIrNf5yaZuJef33XFA7S/ehLXYco.DPPztQTB.HcWFIa2U1fuQv.G',
       'Pengusaha', 'Usaha Pengusaha'
WHERE NOT EXISTS (
  SELECT 1 FROM users WHERE email = 'pengusaha@sistemkeuangan.id'
);

SET @pengusaha_id = (SELECT id FROM users WHERE email = 'pengusaha@sistemkeuangan.id' LIMIT 1);

INSERT INTO settings (user_id, business_name, admin_name, email)
SELECT @pengusaha_id, 'Usaha Pengusaha', 'Pengusaha Demo', 'pengusaha@sistemkeuangan.id'
WHERE NOT EXISTS (
  SELECT 1 FROM settings WHERE user_id = @pengusaha_id
);

INSERT INTO categories (user_id, name, type)
SELECT @pengusaha_id, 'Penjualan Toko', 'Pemasukan'
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE user_id = @pengusaha_id AND name = 'Penjualan Toko');
INSERT INTO categories (user_id, name, type)
SELECT @pengusaha_id, 'Makan', 'Pengeluaran'
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE user_id = @pengusaha_id AND name = 'Makan');
INSERT INTO categories (user_id, name, type)
SELECT @pengusaha_id, 'Keseharian', 'Pengeluaran'
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE user_id = @pengusaha_id AND name = 'Keseharian');
INSERT INTO categories (user_id, name, type)
SELECT @pengusaha_id, 'Pakaian', 'Pengeluaran'
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE user_id = @pengusaha_id AND name = 'Pakaian');

INSERT INTO transactions (user_id, date, description, type, category, amount)
SELECT @pengusaha_id, '2026-06-15', 'Makan Karyawan', 'Pengeluaran', 'Makan', 300000
WHERE NOT EXISTS (SELECT 1 FROM transactions WHERE user_id = @pengusaha_id AND description = 'Makan Karyawan' AND date = '2026-06-15');
INSERT INTO transactions (user_id, date, description, type, category, amount)
SELECT @pengusaha_id, '2026-07-03', 'Makan Siang', 'Pengeluaran', 'Makan', 125000
WHERE NOT EXISTS (SELECT 1 FROM transactions WHERE user_id = @pengusaha_id AND description = 'Makan Siang' AND date = '2026-07-03');
INSERT INTO transactions (user_id, date, description, type, category, amount)
SELECT @pengusaha_id, '2026-07-18', 'Konsumsi Rapat', 'Pengeluaran', 'Makan', 210000
WHERE NOT EXISTS (SELECT 1 FROM transactions WHERE user_id = @pengusaha_id AND description = 'Konsumsi Rapat' AND date = '2026-07-18');
INSERT INTO transactions (user_id, date, description, type, category, amount)
SELECT @pengusaha_id, '2026-06-20', 'Belanja Harian', 'Pengeluaran', 'Keseharian', 400000
WHERE NOT EXISTS (SELECT 1 FROM transactions WHERE user_id = @pengusaha_id AND description = 'Belanja Harian' AND date = '2026-06-20');
INSERT INTO transactions (user_id, date, description, type, category, amount)
SELECT @pengusaha_id, '2026-07-12', 'Listrik & Air', 'Pengeluaran', 'Keseharian', 350000
WHERE NOT EXISTS (SELECT 1 FROM transactions WHERE user_id = @pengusaha_id AND description = 'Listrik & Air' AND date = '2026-07-12');
INSERT INTO transactions (user_id, date, description, type, category, amount)
SELECT @pengusaha_id, '2026-06-10', 'Seragam Baru', 'Pengeluaran', 'Pakaian', 500000
WHERE NOT EXISTS (SELECT 1 FROM transactions WHERE user_id = @pengusaha_id AND description = 'Seragam Baru' AND date = '2026-06-10');
INSERT INTO transactions (user_id, date, description, type, category, amount)
SELECT @pengusaha_id, '2026-07-20', 'Kaos Toko', 'Pengeluaran', 'Pakaian', 275000
WHERE NOT EXISTS (SELECT 1 FROM transactions WHERE user_id = @pengusaha_id AND description = 'Kaos Toko' AND date = '2026-07-20');
INSERT INTO transactions (user_id, date, description, type, category, amount)
SELECT @pengusaha_id, '2026-07-22', 'Penjualan Harian', 'Pemasukan', 'Penjualan Toko', 2500000
WHERE NOT EXISTS (SELECT 1 FROM transactions WHERE user_id = @pengusaha_id AND description = 'Penjualan Harian' AND date = '2026-07-22');
