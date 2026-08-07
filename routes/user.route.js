const express = require("express");
const router = require('express').Router();

const User = require('../models/user.model');
const Trade = require('../models/livetradingSchema');
const Widthdraw = require('../models/widthdrawSchema');
const Deposit = require('../models/depositSchema');
const Upgrade = require('../models/upgradeSchema');
const Verify = require('../models/verifySchema');
const CopyTrade = require('../models/CopyTrade');
const Affliate = require('../models/affiliate');
const Wallet = require("../models/walletAddress");

const multer = require('multer');
const path = require('path')
const cloudinary = require('cloudinary').v2;
const fs = require('fs');

// ===================== Cloudinary Config =====================
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

console.log("===== CLOUDINARY CONFIG =====");
console.log({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret_exists: !!process.env.CLOUDINARY_API_SECRET
});
console.log("=============================");

// ===================== Multer Config =====================
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    fileFilter: (req, file, cb) => {
        const filetypes = /jpeg|jpg|png/;
        const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = filetypes.test(file.mimetype);
        if (extname && mimetype) {
            return cb(null, true);
        }
        cb(new Error('Error: Images only (jpeg, jpg, png)!'));
    }
});

const upgradeUpload = upload.single('image');

console.log("===== MULTER READY =====");
console.log("Upload directory: public/uploads");
console.log("========================");

const uploadFields = upload.fields([
    { name: 'idcardFront', maxCount: 1 },
    { name: 'idcardBack', maxCount: 1 }
]);

// ===================== YOUR ORIGINAL ROUTES (Fully Intact) =====================

router.get('/dashboard', async (req, res) => {
    res.render('user/dashboard');
});

router.get('/navbarPage', async (req, res) => {
    res.render('user/navbarPage');
});

router.get('/verify', async (req, res) => {
    const { id } = req.user;
    const user = await User.findById(id);
    res.render('user/verify', { user });
});

// ===================== VERIFY ROUTE (PROFESSIONAL VERSION) =====================
router.post('/verify/:id', uploadFields, async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            req.flash('error', 'User not found');
            return res.redirect('back');
        }

        if (user.kycVerified) {
            req.flash('error', 'User is already verified');
            return res.redirect('back');
        }

        const {
            email, username, fullname, city, gender, dob,
            marital_status, age, address
        } = req.body;

        // Validate required fields
        if (!email?.trim() || !username?.trim() || !fullname?.trim() || 
            !city?.trim() || !gender?.trim() || !dob?.trim() || 
            !marital_status?.trim() || !age?.trim() || !address?.trim()) {
            req.flash('error', 'All fields are required');
            return res.redirect('back');
        }

        // Check both ID card images
        if (!req.files['idcardFront'] || !req.files['idcardBack']) {
            req.flash('error', 'Both front and back ID card images are required');
            return res.redirect('back');
        }

        const frontFilePath = req.files['idcardFront'][0].path;
        const backFilePath = req.files['idcardBack'][0].path;

        let idcardFront = null;
        let idcardBack = null;

        // Upload Front ID to Cloudinary
        try {
            const frontResult = await cloudinary.uploader.upload(frontFilePath, {
                folder: 'verifications/front',
                resource_type: 'image'
            });
            idcardFront = frontResult.secure_url;
            fs.unlinkSync(frontFilePath); // Delete local file
        } catch (error) {
            console.error('Front image upload error:', error);
            if (fs.existsSync(frontFilePath)) fs.unlinkSync(frontFilePath);
            req.flash('error', 'Failed to upload front ID image');
            return res.redirect('back');
        }

        // Upload Back ID to Cloudinary
        try {
            const backResult = await cloudinary.uploader.upload(backFilePath, {
                folder: 'verifications/back',
                resource_type: 'image'
            });
            idcardBack = backResult.secure_url;
            fs.unlinkSync(backFilePath); // Delete local file
        } catch (error) {
            console.error('Back image upload error:', error);
            if (fs.existsSync(backFilePath)) fs.unlinkSync(backFilePath);
            req.flash('error', 'Failed to upload back ID image');
            return res.redirect('back');
        }

        // Create Verification Record
        const verification = new Verify({
            email,
            username,
            fullname,
            city,
            gender,
            dateofBirth: dob,
            marital: marital_status,
            age,
            address,
            image: idcardFront,
            backImage: idcardBack,
            owner: user._id
        });

        await verification.save();

        // Update User
        user.verified.push(verification._id);
        user.kycVerified = true;
        await user.save();

        req.flash('success','Your verification application was submitted successfully. Under review now.');
          return res.redirect('/user/verify');

    } catch (error) {
        console.error('Error in verify post:', error);

        // Cleanup files in case of error
        if (req.files?.['idcardFront']?.[0]?.path) {
            try { fs.unlinkSync(req.files['idcardFront'][0].path); } catch(e) {}
        }
        if (req.files?.['idcardBack']?.[0]?.path) {
            try { fs.unlinkSync(req.files['idcardBack'][0].path); } catch(e) {}
        }

        req.flash('error', 'Server error occurred during verification');
        res.redirect('back');
    }
});

router.get('/account', async (req, res) => {
    res.render('user/account');
});

router.get('/trading-live', async (req, res) => {
    res.render('user/live');
});

router.post('/trading-live/:id', async (req, res) => {
    try {
        const liveTrade = new Trade({
            type: req.body.type,
            currencypair: req.body.currencypair,
            lotsize: req.body.lotsize,
            entryPrice: req.body.entryPrice,
            stopLoss: req.body.stopLoss,
            takeProfit: req.body.takeProfit,
            action: req.body.action
        });

        await liveTrade.save();

        const id = req.params.id;
        const user = await User.findById(id);
        user.livetrades.push(liveTrade);
        await user.save();

        res.render("user/liveHistory", { user });
    } catch (error) {
        console.log(error);
    }
});

router.get('/tradinghistory/:id', async (req, res) => {
    const id = req.params.id;
    const user = await User.findById(id).populate("livetrades");
    res.render("user/liveHistory", { user });
});

router.get('/accountUpgrade', async (req, res) => {
    try {

        const wallet = await Wallet.findOne();

        res.render('user/accountUpgrade', {
            user: req.user,
            wallet: wallet || null,
            messages: {
                success: req.flash('success'),
                error: req.flash('error'),
                info: req.flash('info')
            }
        });

    } catch (error) {

        console.error(error);

        res.render('user/accountUpgrade', {
            user: req.user,
            wallet: null,
            messages: {
                success: [],
                error: ['Unable to load page'],
                info: []
            }
        });
    }
});

 router.post(
    '/accountUpgrade/:id',
    (req, res, next) => {

        upgradeUpload(req, res, function (err) {

            if (err) {
                console.error("UPGRADE MULTER ERROR:", err);

                req.flash('error', err.message);

                return res.redirect('back');
            }

            next();
        });

    },
    async (req, res) => {

        try {

            if (!req.file) {

                req.flash('error', 'Upgrade payment proof image is required');

                return res.redirect('back');
            }

            const user = await User.findById(req.params.id);

            if (!user) {

                if (
                    req.file.path &&
                    fs.existsSync(req.file.path)
                ) {
                    fs.unlinkSync(req.file.path);
                }

                req.flash('error', 'User not found');

                return res.redirect('back');
            }

            console.log("===== UPGRADE CLOUDINARY UPLOAD START =====");

            const uploadResult = await cloudinary.uploader.upload(
                req.file.path,
                {
                    folder: 'upgrades/proofs',
                    resource_type: 'image'
                }
            );

            console.log("===== UPGRADE CLOUDINARY UPLOAD COMPLETE =====");

            const imageUrl = uploadResult.secure_url;

            if (
                req.file.path &&
                fs.existsSync(req.file.path)
            ) {
                fs.unlinkSync(req.file.path);
            }

            const upgrade = new Upgrade({
                amount: req.body.amount,
                method: req.body.method,
                image: imageUrl
            });

            await upgrade.save();

            user.upgrades.push(upgrade._id);

            await user.save();

           req.flash(
           'success',
          `Upgrade request for ${upgrade._id} successfully submitted and is under review`
            );

return res.redirect('back');

            return res.redirect('back');

        } catch (error) {

            console.error("UPGRADE ERROR:", error);

            try {

                if (
                    req.file &&
                    req.file.path &&
                    fs.existsSync(req.file.path)
                ) {
                    fs.unlinkSync(req.file.path);
                }

            } catch (cleanupError) {

                console.error(
                    "UPGRADE CLEANUP ERROR:",
                    cleanupError
                );
            }

            req.flash(
                'error',
                'Unable to submit upgrade request'
            );

            return res.redirect('back');
        }
    }
);

router.get('/let', async (req, res) => {
    res.render('user/let');
});


router.get('/depositHistory/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const user = await User.findById(id).populate("deposits");
        res.render('user/depositHistory', { user });
    } catch (error) {
        console.log(error);
    }
});

router.get('/withdrawal', async (req, res) => {
    res.render('user/widthdrawFunds');
});

router.post('/widthdraw/:id', async (req, res, next) => {
    try {
        const widthdraw = new Widthdraw({
            amount: req.body.amount,
            type: req.body.type,
            status: req.body.status,
            narration: req.body.narration
        });

        await widthdraw.save();

        const id = req.params.id;
        const user = await User.findById(id);
        user.widthdraws.push(widthdraw);
        await user.save();

        res.render('user/widthdrawHistory', { user });
    } catch (error) {
        next(error);
    }
});

router.get('/widthdrawHistory/:id', async (req, res) => {
    const id = req.params.id;
    const user = await User.findById(id).populate("widthdraws");
    res.render('user/widthdrawHistory', { user });
});

// ===================== INTEGRATED FEATURES (Affiliate + Copy Expert + Improved Deposit) =====================

// Improved Deposit Flow
router.get("/deposit", async (req, res) => {
    try {
        const wallet = await Wallet.findOne();
        res.render('user/deposit', { wallet });
    } catch (error) {
        console.error(error);
        res.render('user/fundAccount', { wallet: null });
    }
});

// ===================== IMPROVED DEPOSIT ROUTE (Force Session Save) =====================
router.post("/deposit/:id", async (req, res) => {
    try {
        const { depositmethod, amount } = req.body;

        if (!depositmethod || !amount || parseFloat(amount) < 5) {
            return res.status(400).json({ error: 'Invalid deposit data' });
        }

        // Save to session
        req.session.deposit = { 
            type: depositmethod, 
            amount: parseFloat(amount) 
        };

        // FORCE session to be saved before responding
        await new Promise((resolve, reject) => {
            req.session.save((err) => {
                if (err) {
                    console.error("Session Save Error:", err);
                    reject(err);
                } else {
                    resolve();
                }
            });
        });

        console.log("✅ Session saved successfully:", req.session.deposit);

        res.status(200).json({ 
            success: true, 
            message: 'Deposit initiated successfully' 
        });

    } catch (error) {
        console.error("Deposit Route Error:", error);
        res.status(500).json({ error: 'Server error' });
    }
});


 router.get("/payment", async (req, res) => {
    try {

        const { type, amount } = req.session.deposit || {};

        console.log("===== PAYMENT PAGE =====");
        console.log("SESSION:", req.session.deposit);
        console.log("========================");

        if (!type || !amount) {
            req.flash('error', 'Deposit session expired. Please start again.');
            return res.redirect('/user/deposit');
        }

        const wallet = await Wallet.findOne();

        res.render('user/payment', {
            user: req.user,
            wallet,
            depositType: type,
            depositAmount: amount
        });

    } catch (error) {
        console.error("PAYMENT PAGE ERROR:", error);
        res.redirect('/user/deposit');
    }
});


router.post(
    "/payment/:id",
    (req, res, next) => {

        upload.single('depositProof')(req, res, function (err) {

            if (err) {
                console.error("MULTER ERROR:", err);

                return res.status(400).json({
                    error: err.message
                });
            }

            next();
        });

    },
    async (req, res) => {

        try {

            const { id } = req.params;
            const { narration } = req.body;
            const sessionData = req.session.deposit || {};

            console.log("================================");
            console.log("PAYMENT REQUEST RECEIVED");
            console.log("User ID:", id);
            console.log("Session:", sessionData);
            console.log("Body:", req.body);
            console.log("File:", req.file);
            console.log("================================");

            if (!sessionData.type || !sessionData.amount) {
                return res.status(400).json({
                    error: 'Session expired. Please start deposit again.'
                });
            }

            if (!req.file) {
                return res.status(400).json({
                    error: 'Payment proof image was not received.'
                });
            }

            const user = await User.findById(id);

            if (!user) {
                return res.status(404).json({
                    error: 'User not found'
                });
            }

            console.log("===== BEFORE CLOUDINARY =====");

            const uploadResult = await cloudinary.uploader.upload(
                req.file.path,
                {
                    folder: 'deposits/proofs',
                    resource_type: 'image'
                }
            );

            console.log("===== AFTER CLOUDINARY =====");

            const imageUrl = uploadResult.secure_url;

            if (req.file.path && fs.existsSync(req.file.path)) {
                fs.unlinkSync(req.file.path);
            }

            const deposit = new Deposit({
                type: sessionData.type,
                amount: String(sessionData.amount),
                status: 'pending',
                image: imageUrl,
                narration: narration?.trim() || 'Payment',
                owner: user._id
            });

            await deposit.save();

            user.deposits.push(deposit._id);

            await user.save();

            delete req.session.deposit;

            await new Promise((resolve, reject) => {
                req.session.save((err) => {
                    if (err) reject(err);
                    else resolve();
                });
            });

            console.log("===== DEPOSIT SAVED =====");
            console.log("Deposit ID:", deposit._id);
            console.log("=========================");

            return res.status(200).json({
                success: true,
                message: 'Payment submitted successfully. Awaiting admin approval.'
            });

        } catch (error) {

            console.error("================================");
            console.error("PAYMENT CRITICAL ERROR");
            console.error(error);
            console.error(error.stack);
            console.error("================================");

            try {

                if (
                    req.file &&
                    req.file.path &&
                    fs.existsSync(req.file.path)
                ) {
                    fs.unlinkSync(req.file.path);
                }

            } catch (cleanupError) {
                console.error("CLEANUP ERROR:", cleanupError);
            }

            return res.status(500).json({
                error: error.message
            });
        }
    }
);

// ===================== Affiliate Routes =====================

router.get('/page/:id', async (req, res) => {
    try {

        const id = req.params.id;

        const user = await User.findById(id)
            .populate('affliates')
            .lean();

        if (!user) {
            return res.redirect('/dashboard');
        }

        res.render('user/affiliate', {
            user,
            success: req.flash('success'),
            error: req.flash('error')
        });

    } catch (error) {

        console.error(error);

        res.redirect('/dashboard');

    }
});


router.post('/page/:id', async (req, res) => {
    try {

        const { aff_plan_id, amount } = req.body;
        const userId = req.params.id;

        const user = await User.findById(userId);

        if (!user) {
            return res.redirect(`/user/page/${userId}`);
        }

        const plans = [
            {
                id: '3',
                type: 'affiliate tier bot',
                min: 100,
                max: 1000,
                roi: '10550%',
                duration: '3 days'
            },
            {
                id: '4',
                type: 'affiliate tier bot niche',
                min: 2000,
                max: 10000,
                roi: '50000%',
                duration: '10 days'
            },
            {
                id: '5',
                type: 'affiliate tier bot ecommerce',
                min: 5000,
                max: 100000,
                roi: '5500%',
                duration: '31 days'
            }
        ];

        const plan = plans.find(
            p => p.id === aff_plan_id
        );

        if (!plan) {
            return res.redirect(`/user/page/${userId}`);
        }

        const amountNum = parseFloat(amount);

        if (
            isNaN(amountNum) ||
            amountNum < plan.min ||
            amountNum > plan.max
        ) {
            return res.redirect(`/user/page/${userId}`);
        }

        const currentBalance = Number(user.balance || 0);

        if (currentBalance < amountNum) {
            return res.redirect(`/user/page/${userId}`);
        }

        user.balance = Number(
            (currentBalance - amountNum).toFixed(2)
        );

        await user.save();

        const affiliate = new Affliate({
            amount: amountNum.toFixed(2),
            type: plan.type,
            roi: plan.roi,
            duration: plan.duration,
            owner: [userId]
        });

        await affiliate.save();

        user.affliates.push(affiliate._id);

        await user.save();

        return res.redirect(`/user/page/${userId}`);

    } catch (error) {

        console.error(error);

        return res.redirect(
            `/user/page/${req.params.id}`
        );
    }
});

router.get('/page/:id/affiliates', async (req, res) => {
    try {
        const user = await User.findById(req.params.id).populate('affliates').lean();
        res.json(user ? user.affliates : []);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch affiliates' });
    }
});

router.get('/page/:id/user', async (req, res) => {
    try {
        const user = await User.findById(req.params.id).lean();
        res.json(user || {});
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch user' });
    }
});

// ===================== Copy Expert Routes =====================
router.get("/copy-expert", async (req, res) => {
    try {
        const copyTrades = await CopyTrade.find({ owner: null }).select('traderName traderImage profitShare winRate');
        res.render('user/copy-expert', { copyTrades });
    } catch (error) {
        console.error(error);
        res.redirect('/dashboard');
    }
});

// router.post("/copy-expert", async (req, res) => {
//     try {
//         const { traderName, amount, duration, user_id } = req.body;

//         const user = await User.findById(user_id);
//         if (!user || parseFloat(amount) > parseFloat(user.available)) {
//             return res.status(400).json({ error: 'Insufficient balance or invalid request' });
//         }

//         const originalTrade = await CopyTrade.findOne({ traderName, owner: null });
//         if (!originalTrade) return res.status(404).json({ error: 'Trader not found' });

//         const copyTrade = new CopyTrade({
//             traderName,
//             amount: parseFloat(amount),
//             duration: parseInt(duration),
//             startDate: new Date(),
//             endDate: new Date(Date.now() + parseInt(duration) * 24 * 60 * 60 * 1000),
//             winRate: originalTrade.winRate,
//             profitShare: originalTrade.profitShare,
//             status: 'ongoing',
//             owner: user_id
//         });

//         await copyTrade.save();
//         user.copyTrades.push(copyTrade._id);
//         user.available = (parseFloat(user.available) - parseFloat(amount)).toFixed(2);
//         await user.save();

//         res.status(200).json({ message: 'Copy trade started successfully' });
//     } catch (error) {
//         console.error(error);
//         res.status(500).json({ error: 'Server error' });
//     }
// });

router.post("/copy-expert", async (req, res) => {
    try {

        const {
            traderName,
            amount,
            duration,
            user_id
        } = req.body;

        const user = await User.findById(user_id);

        if (
            !user ||
            parseFloat(amount) > parseFloat(user.balance)
        ) {
            return res.status(400).json({
                error: 'Insufficient balance or invalid request'
            });
        }

        const originalTrade = await CopyTrade.findOne({
            traderName,
            owner: null
        });

        if (!originalTrade) {
            return res.status(404).json({
                error: 'Trader not found'
            });
        }

        const copyTrade = new CopyTrade({
            traderName,
            amount: parseFloat(amount),
            duration: parseInt(duration),
            startDate: new Date(),
            endDate: new Date(
                Date.now() +
                parseInt(duration) *
                24 *
                60 *
                60 *
                1000
            ),
            winRate: originalTrade.winRate,
            profitShare: originalTrade.profitShare,
            status: 'ongoing',
            owner: user_id
        });

        await copyTrade.save();

        user.copyTrades.push(copyTrade._id);

        user.balance = (
            parseFloat(user.balance) -
            parseFloat(amount)
        ).toFixed(2);

        await user.save();

        res.status(200).json({
            message: 'Copy trade started successfully'
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            error: 'Server error'
        });

    }
});

router.get('/ongoing-copy-trades/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        const user = await User.findById(userId).populate({
            path: 'copyTrades',
            match: { status: 'ongoing' }
        });

        if (!user) return res.redirect('/dashboard');

        res.render('user/ongoing-copy-trades', { 
            user: { _id: user._id, fullname: user.fullname },
            copyTrades: user.copyTrades 
        });
    } catch (error) {
        console.error(error);
        res.redirect('/dashboard');
    }
});

module.exports = router;