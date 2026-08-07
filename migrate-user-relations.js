const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

const User = require('./models/user.model');           // ← Adjust path if needed
const Wallet = require('./models/walletAddress');
const CopyTrade = require('./models/CopyTrade');
const Affliate = require('./models//affiliate');

// ====================== CONFIG ======================
const MONGO_URI = process.env.MONGODB_URI;

if (!MONGO_URI) {
    console.error('❌ MONGODB_URI is not defined in your .env file');
    process.exit(1);
}

async function migrateUsers() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('✅ Connected to MongoDB successfully!\n');

        const users = await User.find({}).lean();
        console.log(`Found ${users.length} users. Starting migration...\n`);

        let updatedCount = 0;

        for (const user of users) {
            let needsUpdate = false;
            const updateData = {};

            // ==================== 1. WALLET ====================
            if (!user.wallets || user.wallets.length === 0) {
                const wallet = await Wallet.create({
                    owner: user._id,
                    btc_address: "gj762346yshshshkshkshksd",
                    eth_address: "gj762346yshshshkshkshksd",
                    usdt_address: "gj762346yshshshkshkshksd",
                    usdc_address: "gj762346yshshshkshkshksdusdc",
                    cashapp: "$Bitcoin",
                    paypal: "example@gmail.com",
                });

                updateData.wallets = [wallet._id];
                needsUpdate = true;
                console.log(`   ✅ Wallet created for ${user.email}`);
            }

            // ==================== 2. COPY TRADE ====================
            if (!user.copyTrades || user.copyTrades.length === 0) {
                const defaultCopyTrade = await CopyTrade.create({
                    traderName: "Master Trader",
                    traderImage: "/assets/img/default-trader.jpg",
                    profitShare: 30,
                    winRate: 85,
                    amount: 100,
                    duration: 30,
                    status: "ongoing",
                    owner: user._id,
                });

                updateData.copyTrades = [defaultCopyTrade._id];
                needsUpdate = true;
                console.log(`   ✅ Default CopyTrade created for ${user.email}`);
            }

            // ==================== 3. AFFILIATE ====================
            if (!user.affliates || user.affliates.length === 0) {
                const defaultAffiliate = await Affliate.create({
                    amount: "0",
                    type: "referral",
                    roi: "0",
                    duration: "30",
                    owner: [user._id]
                });

                updateData.affliates = [defaultAffiliate._id];
                needsUpdate = true;
                console.log(`   ✅ Default Affiliate created for ${user.email}`);
            }

            // Update user if anything was created
            if (needsUpdate) {
                await User.findByIdAndUpdate(user._id, { $set: updateData });
                updatedCount++;
            }
        }

        console.log(`\n🎉 Migration completed successfully!`);
        console.log(`   ${updatedCount} users were updated.`);

    } catch (error) {
        console.error('❌ Migration failed:', error.message);
    } finally {
        await mongoose.disconnect();
        console.log('🔌 Disconnected from MongoDB');
    }
}

// Run the script
migrateUsers();