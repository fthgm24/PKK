-- Database: pkk
-- Sesuai dengan phpMyAdmin (5 tabel: categories, events, settings, transactions, users)

CREATE DATABASE IF NOT EXISTS pkk CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE pkk;

-- 1. Tabel users (2 Rows)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('Administrator','Manager Keuangan','Pengguna','Pengusaha') DEFAULT 'Administrator',
  business_name VARCHAR(150) DEFAULT 'Keuangan Saya',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Tabel settings (1 Row)
CREATE TABLE IF NOT EXISTS settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  business_name VARCHAR(150) DEFAULT 'Keuangan Saya',
  admin_name VARCHAR(100) DEFAULT '',
  email VARCHAR(100) DEFAULT '',
  theme ENUM('light','dark') DEFAULT 'light',
  currency VARCHAR(10) DEFAULT 'IDR',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. Tabel categories (6 Rows)
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  type ENUM('Pemasukan','Pengeluaran') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. Tabel transactions (5 Rows)
CREATE TABLE IF NOT EXISTS transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  date DATE NOT NULL,
  description VARCHAR(255) NOT NULL,
  type ENUM('Pemasukan','Pengeluaran') NOT NULL,
  category VARCHAR(100) NOT NULL,
  amount BIGINT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. Tabel events (3 Rows)
CREATE TABLE IF NOT EXISTS events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  event_name VARCHAR(200) NOT NULL,
  event_date DATE NOT NULL,
  location VARCHAR(255) NOT NULL,
  package VARCHAR(100) NOT NULL,
  status ENUM('Selesai','Mendatang','Dibatalkan') DEFAULT 'Mendatang',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Seed Data Users (3 rows)
INSERT INTO users (name, email, password, role, business_name) VALUES
('Astor', 'admin@sistemkeuangan.id', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Administrator', 'Keuangan Saya'),
('Pengguna Keuangan', 'staff@sistemkeuangan.id', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Pengguna', 'Keuangan Saya'),
('Pengusaha Demo', 'pengusaha@sistemkeuangan.id', '$2y$10$PIrNf5yaZuJef33XFA7S/ehLXYco.DPPztQTB.HcWFIa2U1fuQv.G', 'Pengusaha', 'Usaha Pengusaha');

-- Seed Data Settings (2 rows)
INSERT INTO settings (user_id, business_name, admin_name, email) VALUES
(1, 'Keuangan Saya', 'Astor', 'admin@sistemkeuangan.id'),
(3, 'Usaha Pengusaha', 'Pengusaha Demo', 'pengusaha@sistemkeuangan.id');

-- Seed Data Categories (6 rows)
INSERT INTO categories (user_id, name, type) VALUES
(1, 'Penjualan', 'Pemasukan'),
(1, 'Pendapatan Lain', 'Pemasukan'),
(1, 'Merchandise', 'Pemasukan'),
(1, 'Operasional', 'Pengeluaran'),
(1, 'Transportasi', 'Pengeluaran'),
(1, 'Maintenance Alat', 'Pengeluaran'),
(1, 'Makan', 'Pengeluaran'),
(1, 'Keseharian', 'Pengeluaran'),
(1, 'Pakaian', 'Pengeluaran');

INSERT INTO categories (user_id, name, type) VALUES
(3, 'Penjualan Toko', 'Pemasukan'),
(3, 'Makan', 'Pengeluaran'),
(3, 'Keseharian', 'Pengeluaran'),
(3, 'Pakaian', 'Pengeluaran');

-- Seed Data Transactions (5 rows)
INSERT INTO transactions (user_id, date, description, type, category, amount) VALUES
(1, '2026-07-22', 'Wedding A', 'Pemasukan', 'Penjualan', 800000),
(1, '2026-07-22', 'Beli Perlengkapan', 'Pengeluaran', 'Operasional', 120000),
(1, '2026-07-21', 'Wisuda B', 'Pemasukan', 'Penjualan', 600000),
(1, '2026-07-21', 'Transportasi Event', 'Pengeluaran', 'Transportasi', 80000),
(1, '2026-07-20', 'Birthday Party', 'Pemasukan', 'Penjualan', 500000),
(1, '2026-07-22', 'Makan Siang Tim', 'Pengeluaran', 'Makan', 75000),
(1, '2026-07-18', 'Konsumsi Rapat', 'Pengeluaran', 'Makan', 120000),
(1, '2026-07-21', 'Belanja Harian', 'Pengeluaran', 'Keseharian', 150000),
(1, '2026-07-15', 'Perlengkapan Usaha', 'Pengeluaran', 'Keseharian', 90000),
(1, '2026-07-20', 'Seragam Kerja', 'Pengeluaran', 'Pakaian', 250000),
(1, '2026-07-10', 'Kaos Tim', 'Pengeluaran', 'Pakaian', 180000),
(3, '2026-06-15', 'Makan Karyawan', 'Pengeluaran', 'Makan', 300000),
(3, '2026-07-03', 'Makan Siang', 'Pengeluaran', 'Makan', 125000),
(3, '2026-07-18', 'Konsumsi Rapat', 'Pengeluaran', 'Makan', 210000),
(3, '2026-06-20', 'Belanja Harian', 'Pengeluaran', 'Keseharian', 400000),
(3, '2026-07-12', 'Listrik & Air', 'Pengeluaran', 'Keseharian', 350000),
(3, '2026-06-10', 'Seragam Baru', 'Pengeluaran', 'Pakaian', 500000),
(3, '2026-07-20', 'Kaos Toko', 'Pengeluaran', 'Pakaian', 275000),
(3, '2026-07-22', 'Penjualan Harian', 'Pemasukan', 'Penjualan Toko', 2500000);

-- Seed Data Events (3 rows)
INSERT INTO events (user_id, event_name, event_date, location, package, status) VALUES
(1, 'Wedding A (Budi & Annisa)', '2026-07-22', 'Hotel Mulia, Jakarta', 'Paket Premium', 'Selesai'),
(1, 'Wisuda B (Universitas X)', '2026-07-21', 'Balai Kartini', 'Paket Standar', 'Selesai'),
(1, 'Birthday Party C (Rina 17th)', '2026-07-28', 'Cafe Skyline', 'Paket Hemat', 'Mendatang');
