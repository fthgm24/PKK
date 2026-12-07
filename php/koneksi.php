<?php
/**
 * File Koneksi Database MySQL
 * Database Name: pkk
 */

$host = "localhost";
$user = "root";
$pass = ""; // Default Laragon/XAMPP password kosong
$db   = "pkk";

// Membuat koneksi ke MySQL
$conn = mysqli_connect($host, $user, $pass, $db);

// Memeriksa koneksi
if (!$conn) {
    die("Koneksi ke database '$db' gagal: " . mysqli_connect_error());
}

// Set karakter encoding ke utf8mb4
mysqli_set_charset($conn, "utf8mb4");

// Pastikan role Pengusaha & Pengguna tersedia pada database yang sudah berjalan.
$roleColumn = mysqli_query($conn, "SHOW COLUMNS FROM users LIKE 'role'");
if ($roleColumn) {
    $roleInfo = mysqli_fetch_assoc($roleColumn);
    if ($roleInfo) {
        $roleType = $roleInfo['Type'];

        // Migrasi role lama 'Staff Booth' menjadi 'Pengguna'
        if (strpos($roleType, "'Staff Booth'") !== false) {
            mysqli_query($conn, "ALTER TABLE users MODIFY COLUMN role ENUM('Administrator', 'Manager Keuangan', 'Staff Booth', 'Pengguna', 'Pengusaha') DEFAULT 'Administrator'");
            mysqli_query($conn, "UPDATE users SET role = 'Pengguna' WHERE role = 'Staff Booth'");
            $roleType = "enum('Administrator','Manager Keuangan','Pengguna','Pengusaha')";
        }

        if (strpos($roleType, "'Pengusaha'") === false || strpos($roleType, "'Pengguna'") === false) {
            mysqli_query($conn, "ALTER TABLE users MODIFY COLUMN role ENUM('Administrator', 'Manager Keuangan', 'Pengguna', 'Pengusaha') DEFAULT 'Administrator'");
        }
    }
}

// Notifikasi tes koneksi (bisa dikomentari jika digunakan dalam aplikasi)
// echo "Koneksi berhasil ke database: " . $db;
?>