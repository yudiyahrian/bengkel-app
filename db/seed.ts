import "dotenv/config";
import { db } from "./index";
import {
  user,
  customers,
  vehicles,
  products,
  services,
  invoices,
  invoiceItems,
  reminders,
  vehicleEstimations,
  account,
} from "./schema";
import { createId } from "@paralleldrive/cuid2";
import bcrypt from "bcryptjs";

async function seed() {
  console.log("🌱 Seeding database...");

  // ─── Users ─────────────────────────────────────────────────────────────────
  console.log("👤 Creating users...");
  const adminId = createId();
  const cashierId = createId();

  await db.insert(user).values([
    {
      id: adminId,
      name: "Admin BengkelPro",
      email: "admin@bengkel.com",
      emailVerified: true,
      role: "admin",
    },
    {
      id: cashierId,
      name: "Kasir Utama",
      email: "kasir@bengkel.com",
      emailVerified: true,
      role: "cashier",
    },
  ]);

  // Create accounts for credential login
  const adminPw = await bcrypt.hash("admin123", 10);
  const cashierPw = await bcrypt.hash("kasir123", 10);

  await db.insert(account).values([
    {
      id: createId(),
      accountId: adminId,
      providerId: "credential",
      userId: adminId,
      password: adminPw,
    },
    {
      id: createId(),
      accountId: cashierId,
      providerId: "credential",
      userId: cashierId,
      password: cashierPw,
    },
  ]);

  // ─── Customers ─────────────────────────────────────────────────────────────
  console.log("👥 Creating customers...");
  const customersData = [
    {
      id: createId(),
      fullName: "Budi Santoso",
      phoneNumber: "08123456789",
      address: "Jl. Merdeka No. 10, Jakarta",
      email: "budi@email.com",
    },
    {
      id: createId(),
      fullName: "Siti Rahayu",
      phoneNumber: "08234567890",
      address: "Jl. Sudirman No. 25, Bandung",
      email: "siti@email.com",
    },
    {
      id: createId(),
      fullName: "Agus Wijaya",
      phoneNumber: "08345678901",
      address: "Jl. Pemuda No. 5, Surabaya",
    },
    {
      id: createId(),
      fullName: "Dewi Kusuma",
      phoneNumber: "08456789012",
      address: "Jl. Gatot Subroto No. 88, Jakarta",
    },
    {
      id: createId(),
      fullName: "Hendra Gunawan",
      phoneNumber: "08567890123",
      address: "Jl. Ahmad Yani No. 15, Yogyakarta",
    },
    {
      id: createId(),
      fullName: "Rina Marlina",
      phoneNumber: "08678901234",
      address: "Jl. Diponegoro No. 30, Semarang",
    },
  ];
  await db.insert(customers).values(customersData);

  // ─── Vehicles ──────────────────────────────────────────────────────────────
  console.log("🚗 Creating vehicles...");
  const vehiclesData = [
    {
      id: createId(),
      customerId: customersData[0].id,
      plateNumber: "B1234ABC",
      brand: "Toyota",
      model: "Avanza",
      year: 2019,
      color: "Putih",
      mileage: 45000,
    },
    {
      id: createId(),
      customerId: customersData[0].id,
      plateNumber: "B5678DEF",
      brand: "Honda",
      model: "Beat",
      year: 2021,
      color: "Hitam",
      mileage: 12000,
    },
    {
      id: createId(),
      customerId: customersData[1].id,
      plateNumber: "D2345GHI",
      brand: "Daihatsu",
      model: "Sigra",
      year: 2020,
      color: "Silver",
      mileage: 32000,
    },
    {
      id: createId(),
      customerId: customersData[2].id,
      plateNumber: "L3456JKL",
      brand: "Mitsubishi",
      model: "Xpander",
      year: 2022,
      color: "Abu-abu",
      mileage: 18500,
    },
    {
      id: createId(),
      customerId: customersData[3].id,
      plateNumber: "B7890MNO",
      brand: "Honda",
      model: "Jazz",
      year: 2018,
      color: "Merah",
      mileage: 62000,
    },
    {
      id: createId(),
      customerId: customersData[4].id,
      plateNumber: "AB4567PQR",
      brand: "Suzuki",
      model: "Ertiga",
      year: 2021,
      color: "Putih",
      mileage: 25000,
    },
    {
      id: createId(),
      customerId: customersData[5].id,
      plateNumber: "H5678STU",
      brand: "Toyota",
      model: "Calya",
      year: 2020,
      color: "Biru",
      mileage: 38000,
    },
  ];
  await db.insert(vehicles).values(vehiclesData);

  // ─── Products ──────────────────────────────────────────────────────────────
  console.log("📦 Creating products...");
  const productsData = [
    {
      id: createId(),
      name: "Oli Shell Helix HX5 10W-40",
      category: "Oli",
      costPrice: "45000",
      sellingPrice: "65000",
      stock: 50,
      minimumStock: 10,
      unit: "liter",
    },
    {
      id: createId(),
      name: "Oli Shell Helix HX7 5W-40",
      category: "Oli",
      costPrice: "80000",
      sellingPrice: "110000",
      stock: 30,
      minimumStock: 8,
      unit: "liter",
    },
    {
      id: createId(),
      name: "Filter Oli Ori Toyota",
      category: "Filter",
      costPrice: "35000",
      sellingPrice: "55000",
      stock: 25,
      minimumStock: 5,
      unit: "pcs",
    },
    {
      id: createId(),
      name: "Filter Udara Honda",
      category: "Filter",
      costPrice: "45000",
      sellingPrice: "70000",
      stock: 3,
      minimumStock: 5,
      unit: "pcs",
    },
    {
      id: createId(),
      name: "Kampas Rem Depan Toyota",
      category: "Rem",
      costPrice: "120000",
      sellingPrice: "175000",
      stock: 15,
      minimumStock: 4,
      unit: "set",
    },
    {
      id: createId(),
      name: "Busi NGK Iridium",
      category: "Busi",
      costPrice: "45000",
      sellingPrice: "75000",
      stock: 40,
      minimumStock: 10,
      unit: "pcs",
    },
    {
      id: createId(),
      name: "Aki GS Astra 45Ah",
      category: "Aki",
      costPrice: "350000",
      sellingPrice: "480000",
      stock: 8,
      minimumStock: 3,
      unit: "pcs",
    },
    {
      id: createId(),
      name: "Fan Belt Honda Jazz",
      category: "Belt",
      costPrice: "55000",
      sellingPrice: "85000",
      stock: 2,
      minimumStock: 4,
      unit: "pcs",
    },
    {
      id: createId(),
      name: "Coolant Toyota Long Life",
      category: "Cairan",
      costPrice: "30000",
      sellingPrice: "45000",
      stock: 20,
      minimumStock: 5,
      unit: "liter",
    },
    {
      id: createId(),
      name: "Minyak Rem Castrol DOT 4",
      category: "Cairan",
      costPrice: "25000",
      sellingPrice: "40000",
      stock: 18,
      minimumStock: 5,
      unit: "botol",
    },
  ];
  await db.insert(products).values(productsData);

  // ─── Services ──────────────────────────────────────────────────────────────
  console.log("🔧 Creating services...");
  const servicesData = [
    {
      id: createId(),
      name: "Ganti Oli Mesin",
      category: "Servis Berkala",
      servicePrice: "50000",
      notes: "Termasuk pengecekan filter",
    },
    {
      id: createId(),
      name: "Servis Berkala 10.000 km",
      category: "Servis Berkala",
      servicePrice: "150000",
      notes: "Ganti oli, filter, cek rem, cek AC",
    },
    {
      id: createId(),
      name: "Servis Berkala 20.000 km",
      category: "Servis Berkala",
      servicePrice: "250000",
      notes: "Full service termasuk tune up",
    },
    {
      id: createId(),
      name: "Ganti Kampas Rem",
      category: "Rem",
      servicePrice: "75000",
    },
    {
      id: createId(),
      name: "Spooring & Balancing",
      category: "Kaki-kaki",
      servicePrice: "200000",
    },
    {
      id: createId(),
      name: "Cuci Injector",
      category: "Tune Up",
      servicePrice: "300000",
      notes: "Termasuk bahan cleaning",
    },
    {
      id: createId(),
      name: "Ganti Aki",
      category: "Aki",
      servicePrice: "50000",
    },
    {
      id: createId(),
      name: "Servis AC",
      category: "AC",
      servicePrice: "250000",
      notes: "Termasuk isi freon",
    },
    {
      id: createId(),
      name: "Tune Up Ringan",
      category: "Tune Up",
      servicePrice: "100000",
    },
    {
      id: createId(),
      name: "Detailing Interior",
      category: "Detailing",
      servicePrice: "350000",
    },
  ];
  await db.insert(services).values(servicesData);

  // ─── Invoices ──────────────────────────────────────────────────────────────
  console.log("📄 Creating sample invoices...");
  const today = new Date();

  for (let i = 0; i < 15; i++) {
    const invDate = new Date(today);
    invDate.setDate(invDate.getDate() - Math.floor(Math.random() * 30));

    const vehicle =
      vehiclesData[Math.floor(Math.random() * vehiclesData.length)];
    const customer = customersData.find((c) => c.id === vehicle.customerId)!;
    const product =
      productsData[Math.floor(Math.random() * productsData.length)];
    const service =
      servicesData[Math.floor(Math.random() * servicesData.length)];

    const productPrice = parseFloat(product.sellingPrice);
    const servicePrice = parseFloat(service.servicePrice);
    const subtotal = productPrice + servicePrice;
    const statuses = ["paid", "paid", "paid", "dp", "unpaid"] as const;
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const paidAmount =
      status === "paid" ? subtotal : status === "dp" ? subtotal * 0.5 : 0;

    const invId = createId();
    const invNumber = `INV${String(today.getFullYear()).slice(-2)}${String(invDate.getMonth() + 1).padStart(2, "0")}${String(invDate.getDate()).padStart(2, "0")}-${1000 + i}`;

    await db.insert(invoices).values({
      id: invId,
      invoiceNumber: invNumber,
      customerId: customer.id,
      vehicleId: vehicle.id,
      subtotal: subtotal.toString(),
      discount: "0",
      tax: "0",
      total: subtotal.toString(),
      paymentStatus: status,
      paidAmount: paidAmount.toString(),
      remainingAmount: (subtotal - paidAmount).toString(),
      createdAt: invDate,
    });

    await db.insert(invoiceItems).values([
      {
        id: createId(),
        invoiceId: invId,
        itemType: "product",
        productId: product.id,
        itemName: product.name,
        quantity: 1,
        price: product.sellingPrice,
        costPrice: product.costPrice,
        total: product.sellingPrice,
      },
      {
        id: createId(),
        invoiceId: invId,
        itemType: "service",
        serviceId: service.id,
        itemName: service.name,
        quantity: 1,
        price: service.servicePrice,
        costPrice: "0",
        total: service.servicePrice,
      },
    ]);
  }

  // ─── Estimations ───────────────────────────────────────────────────────────
  console.log("🔍 Creating estimations...");
  await db.insert(vehicleEstimations).values([
    {
      id: createId(),
      vehicleId: vehiclesData[0].id,
      issueName: "Radiator bocor",
      issueDescription: "Ada tetesan air di bawah mesin",
      estimatedCost: "500000",
      status: "active",
    },
    {
      id: createId(),
      vehicleId: vehiclesData[0].id,
      issueName: "Rem belakang kurang pakem",
      estimatedCost: "250000",
      status: "in_progress",
    },
    {
      id: createId(),
      vehicleId: vehiclesData[2].id,
      issueName: "AC tidak dingin",
      estimatedCost: "400000",
      status: "active",
    },
    {
      id: createId(),
      vehicleId: vehiclesData[4].id,
      issueName: "Bunyi gemeretak saat belok",
      estimatedCost: "350000",
      status: "solved",
      solvedDate: new Date(),
    },
  ]);

  // ─── Reminders ─────────────────────────────────────────────────────────────
  console.log("🔔 Creating reminders...");
  const reminderDates = [
    new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000), // 5 days ago (overdue)
    new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
    new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
    new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
  ];

  await db.insert(reminders).values([
    {
      id: createId(),
      customerId: customersData[0].id,
      vehicleId: vehiclesData[0].id,
      reminderType: "oil_change",
      reminderDate: reminderDates[0],
      status: "pending",
    },
    {
      id: createId(),
      customerId: customersData[1].id,
      vehicleId: vehiclesData[2].id,
      reminderType: "periodic_service",
      reminderDate: reminderDates[1],
      status: "pending",
    },
    {
      id: createId(),
      customerId: customersData[2].id,
      vehicleId: vehiclesData[3].id,
      reminderType: "periodic_service",
      reminderDate: reminderDates[2],
      status: "pending",
    },
    {
      id: createId(),
      customerId: customersData[3].id,
      vehicleId: vehiclesData[4].id,
      reminderType: "oil_change",
      reminderDate: reminderDates[3],
      status: "pending",
    },
  ]);

  console.log("\n✅ Seed completed successfully!");
  console.log("\n🔑 Demo credentials:");
  console.log("   Admin:  admin@bengkel.com / admin123");
  console.log("   Kasir:  kasir@bengkel.com / kasir123");
  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
