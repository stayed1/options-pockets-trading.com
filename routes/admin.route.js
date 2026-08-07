const mongoose = require('mongoose');
const router = require('express').Router();

const User = require('../models/user.model');
const Deposit = require('../models/depositSchema');
const Widthdraw = require('../models/widthdrawSchema');
const Trade = require('../models/livetradingSchema');
const Upgrade = require('../models/upgradeSchema');
const Verify = require('../models/verifySchema');
const CopyTrade = require('../models/CopyTrade');
const Affliate = require('../models/affiliate');
const Wallet = require("../models/walletAddress");

const multer = require('multer');
const path = require('path');
const cloudinary = require('cloudinary').v2;
const fs = require('fs');

// Cloudinary Configuration
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Multer Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'public/uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }
});

// ===================== YOUR ORIGINAL ADMIN ROUTES =====================

router.get('/adminRoute', async (req, res, next) => {
  try {
    const users = await User.find();
    res.render('admin/adminDashboard', { users });
  } catch (error) {
    next(error);
  }
});

router.get('/viewUser/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      req.flash('error', 'Invalid id');
      return res.redirect('/admin/adminRoute');
    }
    const user = await User.findById(id);
    res.render('admin/viewUser', { user });
  } catch (error) {
    next(error);
  }
});

router.get('/editUser/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      req.flash('error', 'Invalid id');
      return res.redirect('/admin/adminRoute');
    }
    const user = await User.findById(id);
    res.render('admin/editUser', { user });
  } catch (error) {
    next(error);
  }
});

router.post('/editUser/:id', async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, {
      role: req.body.role,
      balance: req.body.balance,
      widthdrawBalance: req.body.widthdrawBalance,
      bonus: req.body.bonus,
      email: req.body.email,
      available: req.body.available,
      session: req.body.session,
      profit: req.body.profit,
      totalDeposit: req.body.totalDeposit,
      verifiedStatus: req.body.verifiedStatus,
      totalWidthdraw: req.body.totalWidthdraw,
      account: req.body.account,
      updatedAt: Date.now()
    });
    req.flash('info', `updated details for ${user.email}`);
    res.redirect('back');
  } catch (error) {
    next(error);
  }
});

router.post('/deleteUser/:id', async (req, res, next) => {
  try {
    await User.deleteOne({ _id: req.params.id });
    res.redirect("/admin/adminRoute");
  } catch (error) {
    console.log(error);
    next(error);
  }
});

router.get('/allFunding', async (req, res, next) => {
  try {
    const deposits = await Deposit.find();
    res.render('admin/allFunding', { deposits });
  } catch (error) {
    next(error);
  }
});

router.get('/viewDeposit/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      req.flash('error', 'Invalid id');
      return res.redirect('/admin/adminRoute');
    }
    const deposit = await Deposit.findById(id);
    res.render('admin/viewDeposits', { deposit });
  } catch (error) {
    next(error);
  }
});

router.get('/editDeposit/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      req.flash('error', 'Invalid id');
      return res.redirect('/admin/adminRoute');
    }
    const deposit = await Deposit.findById(id);
    res.render('admin/editDeposit', { deposit });
  } catch (error) {
    next(error);
  }
});

router.post('/editDeposit/:id', async (req, res, next) => {
  try {
    const deposit = await Deposit.findByIdAndUpdate(req.params.id, {
      type: req.body.type,
      amount: req.body.amount,
      status: req.body.status,
      narration: req.body.narration,
      updatedAt: Date.now()
    });
    req.flash('info', `updated deposit for ${deposit._id} sucessfully`);
    res.redirect('back');
  } catch (error) {
    next(error);
  }
});

router.post('/deleteDeposit/:id', async (req, res, next) => {
  try {
    await Deposit.deleteOne({ _id: req.params.id });
    res.redirect("/admin/allFunding");
  } catch (error) {
    console.log(error);
    next(error);
  }
});

router.get('/allWidthdrawals', async (req, res, next) => {
  try {
    const widthdraws = await Widthdraw.find();
    res.render('admin/allWidthdrawals', { widthdraws });
  } catch (error) {
    next(error);
  }
});

router.get('/viewWidthdrawals/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      req.flash('error', 'Invalid id');
      return res.redirect('/admin/adminRoute');
    }
    const widthdraw = await Widthdraw.findById(id);
    res.render('admin/viewWidthdrawals', { widthdraw });
  } catch (error) {
    next(error);
  }
});

router.get('/editWidthdrawals/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      req.flash('error', 'Invalid id');
      return res.redirect('/admin/adminRoute');
    }
    const widthdraw = await Widthdraw.findById(id);
    res.render('admin/editWidthdrawals', { widthdraw });
  } catch (error) {
    next(error);
  }
});

router.post('/editWidthdrawals/:id', async (req, res, next) => {
  try {
    const widthdraw = await Widthdraw.findByIdAndUpdate(req.params.id, {
      amount: req.body.amount,
      type: req.body.type,
      status: req.body.status,
      narration: req.body.narration,
      updatedAt: Date.now()
    });
    req.flash('info', `updated widthdrawal for ${widthdraw._id} sucessfully`);
    res.redirect('back');
  } catch (error) {
    next(error);
  }
});

router.post('/deleteWidthdrawal/:id', async (req, res, next) => {
  try {
    await Widthdraw.deleteOne({ _id: req.params.id });
    res.redirect("/admin/allWidthdrawals");
  } catch (error) {
    console.log(error);
    next(error);
  }
});

router.get('/allVerify', async (req, res, next) => {
  try {
    const verifys = await Verify.find();
    res.render('admin/allVerification', { verifys });
  } catch (error) {
    next(error);
  }
});

router.get('/viewVerify/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      req.flash('error', 'Invalid id');
      return res.redirect('/admin/adminRoute');
    }
    const verify = await Verify.findById(id);
    res.render('admin/viewVerification', { verify });
  } catch (error) {
    next(error);
  }
});

router.get('/editVerification/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      req.flash('error', 'Invalid id');
      return res.redirect('/admin/adminRoute');
    }
    const verify = await Verify.findById(id);
    res.render('admin/editVerification', { verify });
  } catch (error) {
    next(error);
  }
});

router.post('/editVerification/:id', async (req, res, next) => {
  try {
    const verify = await Verify.findByIdAndUpdate(req.params.id, {
      email: req.body.email,
      username: req.body.username,
      fullname: req.body.fullname,
      city: req.body.city,
      gender: req.body.gender,
      dateofBirth: req.body.dateofBirth,
      marital: req.body.marital,
      age: req.body.age,
      address: req.body.address,
      updatedAt: Date.now()
    });
    req.flash('info', `updated verification for ${verify._id} sucessfully`);
    res.redirect('back');
  } catch (error) {
    next(error);
  }
});

router.post('/deleteVerification/:id', async (req, res, next) => {
  try {
    await Verify.deleteOne({ _id: req.params.id });
    res.redirect("/admin/allVerify");
  } catch (error) {
    next(error);
  }
});

router.get('/all-livetrade', async (req, res, next) => {
  try {
    const livetrade = await Trade.find();
    res.render('admin/allliveTrades', { livetrade });
  } catch (error) {
    next(error);
  }
});

router.get('/view-livetrade/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      req.flash('error', 'Invalid id');
      return res.redirect('/admin/adminRoute');
    }
    const livetrade = await Trade.findById(id);
    res.render('admin/viewallliveTrades', { livetrade });
  } catch (error) {
    next(error);
  }
});

router.get('/edit-livetrade/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      req.flash('error', 'Invalid id');
      return res.redirect('/admin/adminRoute');
    }
    const livetrade = await Trade.findById(id);
    res.render('admin/editallliveTrades', { livetrade });
  } catch (error) {
    next(error);
  }
});

router.post('/edit-livetrade/:id', async (req, res, next) => {
  try {
    const trade = await Trade.findByIdAndUpdate(req.params.id, {
      type: req.body.type,
      currencypair: req.body.currencypair,
      lotsize: req.body.lotsize,
      entryPrice: req.body.entryPrice,
      stopLoss: req.body.stopLoss,
      takeProfit: req.body.takeProfit,
      action: req.body.action,
      updatedAt: Date.now()
    });
    req.flash('info', `updated livetrade successfully`);
    res.redirect('back');
  } catch (error) {
    next(error);
  }
});

router.post('/deletelivetrade/:id', async (req, res, next) => {
  try {
    await Trade.deleteOne({ _id: req.params.id });
    res.redirect("/admin/all-livetrade");
  } catch (error) {
    next(error);
  }
});

router.get('/all-accountUpgrade', async (req, res, next) => {
  try {
    const upgrade = await Upgrade.find();
    res.render('admin/allAccountsUpgrade', { upgrade });
  } catch (error) {
    next(error);
  }
});

router.get('/viewUpgrade/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      req.flash('error', 'Invalid id');
      return res.redirect('/admin/adminRoute');
    }
    const upgrade = await Upgrade.findById(id);
    res.render('admin/viewallAccountsUpgrade', { upgrade });
  } catch (error) {
    next(error);
  }
});

router.get('/editUpgrade/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      req.flash('error', 'Invalid id');
      return res.redirect('/admin/adminRoute');
    }
    const upgrade = await Upgrade.findById(id);
    res.render('admin/editallAccountsUpgrade', { upgrade });
  } catch (error) {
    next(error);
  }
});

router.post('/editUpgrade/:id', async (req, res, next) => {
  try {
    const upgrade = await Upgrade.findByIdAndUpdate(req.params.id, {
      amount: req.body.amount,
      method: req.body.method,
      status: req.body.status,
      updatedAt: Date.now()
    });
    req.flash('info', `updated account-upgrade for ${upgrade._id} sucessfully`);
    res.redirect('back');
  } catch (error) {
    next(error);
  }
});

router.post('/deleteUpgrade/:id', async (req, res, next) => {
  try {
    await Upgrade.deleteOne({ _id: req.params.id });
    res.redirect("/admin/all-accountUpgrade");
  } catch (error) {
    next(error);
  }
});

// ===================== INTEGRATED NEW FEATURES =====================

// Affiliate Routes
router.get('/all-affiliates', async (req, res) => {
    try {

        const page = parseInt(req.query.page) || 1;
        const perPage = 10;

        const sort = req.query.sort || 'createdAt';
        const order = req.query.order === 'asc' ? 1 : -1;

        const sortOptions = {};
        sortOptions[sort] = order;

        const totalAffiliates = await Affliate.countDocuments();

        const affiliates = await Affliate.find()
            .populate('owner')
            .sort(sortOptions)
            .skip((page - 1) * perPage)
            .limit(perPage);

        const totalPages = Math.ceil(totalAffiliates / perPage);

        res.render('admin/allAffiliates', {
            user: req.user,
            affiliates,
            page,
            totalPages,
            sort,
            order: req.query.order || 'desc',
            success: req.flash('success'),
            error: req.flash('error')
        });

    } catch (error) {

        console.error(error);

        req.flash('error', 'Failed to load affiliates');

        res.redirect('/admin/adminRoute');
    }
});

router.post('/deleteAffiliate/:id', async (req, res) => {
    try {

        const affiliate = await Affliate.findById(req.params.id);

        if (!affiliate) {
            req.flash('error', 'Affiliate not found');
            return res.redirect('/all-affiliates');
        }

        await User.updateMany(
            { affliates: affiliate._id },
            { $pull: { affliates: affiliate._id } }
        );

        await Affliate.findByIdAndDelete(req.params.id);

        req.flash('success', 'Affiliate deleted successfully');

        res.redirect('/admin/all-affiliates');

    } catch (error) {

        console.error(error);

        req.flash('error', 'Failed to delete affiliate');

        res.redirect('/all-affiliates');
    }
});

// Copy Trade Routes (Admin)
router.get('/all-copytrades', async (req, res) => {
  try {
    const copyTrades = await CopyTrade.find({ owner: null });
    res.render('admin/allCopyTrades', { copyTrades });
  } catch (error) {
    console.error(error);
    res.redirect('/admin/adminRoute');
  }
});

router.get('/add-copytrader', (req, res) => {

  res.render('admin/addCopytrader', {
    copyTrade: null,
    messages: {
      success: req.flash('success'),
      error: req.flash('error')
    }
  });

});

router.post(
  '/add-copytrader',
  upload.single('traderImage'),
  async (req, res) => {
    try {

      let traderImage = '';

      if (req.file) {
        const result = await cloudinary.uploader.upload(
          req.file.path,
          { folder: 'copytraders' }
        );

        traderImage = result.secure_url;

        fs.unlinkSync(req.file.path);
      }

      const { traderName, profitShare, winRate } = req.body;

      const copyTrade = new CopyTrade({
        traderName,
        traderImage: traderImage || 'default-image-url',
        profitShare: parseFloat(profitShare),
        winRate: parseFloat(winRate)
      });

      await copyTrade.save();

      req.flash(
        'success',
        'Copy Trader created successfully!'
      );

    
      res.redirect('/admin/add-copytrader');

    } catch (error) {

      console.error(error);

      req.flash(
        'error',
        'Failed to create Copy Trader.'
      );

      res.redirect('/admin/add-copytrader');
    }
  }
);

router.get('/edit-copytrade/:id', async (req, res) => {
    try {

        const copyTrade = await CopyTrade.findById(req.params.id);

        if (!copyTrade) {
            req.flash('error', 'Copy trader not found');
            return res.redirect('/admin/all-copytrades');
        }

        res.render('admin/editCopytrader', {
            user: req.user,
            copyTrade,
            messages: {
                success: req.flash('success'),
                error: req.flash('error')
            }
        });

    } catch (error) {

        console.error(error);

        req.flash('error', 'Failed to load copy trader');

        res.redirect('/admin/all-copytrades');
    }
});

router.post('/edit-copytrader/:id', upload.single('traderImage'), async (req, res) => {
    try {

        const copyTrade = await CopyTrade.findById(req.params.id);

        if (!copyTrade) {
            req.flash('error', 'Copy trader not found');
            return res.redirect('/admin/all-copytrades');
        }

        if (req.file) {

            const result = await cloudinary.uploader.upload(
                req.file.path,
                {
                    folder: 'copytraders'
                }
            );

            copyTrade.traderImage = result.secure_url;

            fs.unlinkSync(req.file.path);
        }

        copyTrade.traderName = req.body.traderName;
        copyTrade.profitShare = parseFloat(req.body.profitShare);
        copyTrade.winRate = parseFloat(req.body.winRate);

        await copyTrade.save();

        req.flash('success', 'Copy trader updated successfully');

        res.redirect('/admin/all-copytrades');

    } catch (error) {

        console.error(error);

        req.flash('error', 'Failed to update copy trader');

        res.redirect(`/admin/edit-copytrade/${req.params.id}`);
    }
});

router.post('/delete-copytrade/:id', async (req, res) => {
  try {
    await CopyTrade.findByIdAndDelete(req.params.id);
    res.redirect('/all-copytrades');
  } catch (error) {
    console.error(error);
    res.redirect('/admin/all-copytrades');
  }
});

// User Copy Trades

router.get('/user-copytrades', async (req, res) => {
    try {

        const users = await User.find({
            copyTrades: { $exists: true, $ne: [] }
        }).populate('copyTrades');

        res.render('admin/allUserCopyTrades', {
            user: req.user,
            userCopyTrades: users,
            messages: {
                success: req.flash('success'),
                error: req.flash('error')
            }
        });

    } catch (error) {

        console.error(error);

        req.flash('error', 'Unable to fetch user copy trades');

        res.redirect('/admin/adminRoute');
    }
});

router.get('/edit-user-copytrade/:id', async (req, res) => {
  try {
    const copyTrade = await CopyTrade.findById(req.params.id).populate('owner');
    res.render('admin/editUserCopyTrade', { copyTrade });
  } catch (error) {
    console.error(error);
    res.redirect('/admin/user-copytrades');
  }
});

router.post('/edit-user-copytrade/:id', async (req, res) => {
  try {

    const copyTrade = await CopyTrade.findById(req.params.id);

    if (!copyTrade) {
      return res.redirect(
        '/admin/user-copytrades?error=Copy trade not found'
      );
    }

    copyTrade.amount = req.body.amount;
    copyTrade.duration = req.body.duration;
    copyTrade.status = req.body.status;

    await copyTrade.save();

    return res.redirect(
      '/admin/user-copytrades?success=Copy trade updated successfully'
    );

  } catch (error) {

    console.error(error);

    return res.redirect(
      `/admin/edit-user-copytrade/${req.params.id}?error=Failed to update copy trade`
    );
  }
});

router.post('/delete-user-copytrade/:id', async (req, res) => {
  try {
    await CopyTrade.findByIdAndDelete(req.params.id);
    res.redirect('/admin/user-copytrades');
  } catch (error) {
    console.error(error);
    res.redirect('/admin/user-copytrades');
  }
});

// Wallet Routes
router.get('/all-wallets', async (req, res) => {
  try {
    const wallets = await Wallet.find();
    res.render('admin/wallets', { wallets });
  } catch (error) {
    console.error(error);
    res.redirect('/admin/adminRoute');
  }
});

router.get('/add-wallet', (req, res) => res.render('admin/add-wallet'));


router.post(
    '/add-wallet',
    upload.fields([
        { name: 'btc_image', maxCount: 1 },
        { name: 'eth_image', maxCount: 1 },
        { name: 'usdt_image', maxCount: 1 },
        { name: 'usdc_image', maxCount: 1 },
        { name: 'cashapp_image', maxCount: 1 },
        { name: 'paypal_image', maxCount: 1 }
    ]),
    async (req, res) => {
        try {

            const {
                btc_address,
                eth_address,
                usdt_address,
                usdc_address,
                cashapp,
                paypal
            } = req.body;

            const walletData = {
                btc_address,
                eth_address,
                usdt_address,
                usdc_address,
                cashapp,
                paypal
            };

            if (req.files) {

                if (req.files.btc_image && req.files.btc_image[0]) {

                    const result = await cloudinary.uploader.upload(
                        req.files.btc_image[0].path,
                        {
                            folder: 'wallets/btc'
                        }
                    );

                    walletData.btc_image = result.secure_url;

                    if (fs.existsSync(req.files.btc_image[0].path)) {
                        fs.unlinkSync(req.files.btc_image[0].path);
                    }
                }

                if (req.files.eth_image && req.files.eth_image[0]) {

                    const result = await cloudinary.uploader.upload(
                        req.files.eth_image[0].path,
                        {
                            folder: 'wallets/eth'
                        }
                    );

                    walletData.eth_image = result.secure_url;

                    if (fs.existsSync(req.files.eth_image[0].path)) {
                        fs.unlinkSync(req.files.eth_image[0].path);
                    }
                }

                if (req.files.usdt_image && req.files.usdt_image[0]) {

                    const result = await cloudinary.uploader.upload(
                        req.files.usdt_image[0].path,
                        {
                            folder: 'wallets/usdt'
                        }
                    );

                    walletData.usdt_image = result.secure_url;

                    if (fs.existsSync(req.files.usdt_image[0].path)) {
                        fs.unlinkSync(req.files.usdt_image[0].path);
                    }
                }

                if (req.files.usdc_image && req.files.usdc_image[0]) {

                    const result = await cloudinary.uploader.upload(
                        req.files.usdc_image[0].path,
                        {
                            folder: 'wallets/usdc'
                        }
                    );

                    walletData.usdc_image = result.secure_url;

                    if (fs.existsSync(req.files.usdc_image[0].path)) {
                        fs.unlinkSync(req.files.usdc_image[0].path);
                    }
                }

                if (req.files.cashapp_image && req.files.cashapp_image[0]) {

                    const result = await cloudinary.uploader.upload(
                        req.files.cashapp_image[0].path,
                        {
                            folder: 'wallets/cashapp'
                        }
                    );

                    walletData.cashapp_image = result.secure_url;

                    if (fs.existsSync(req.files.cashapp_image[0].path)) {
                        fs.unlinkSync(req.files.cashapp_image[0].path);
                    }
                }

                if (req.files.paypal_image && req.files.paypal_image[0]) {

                    const result = await cloudinary.uploader.upload(
                        req.files.paypal_image[0].path,
                        {
                            folder: 'wallets/paypal'
                        }
                    );

                    walletData.paypal_image = result.secure_url;

                    if (fs.existsSync(req.files.paypal_image[0].path)) {
                        fs.unlinkSync(req.files.paypal_image[0].path);
                    }
                }
            }

            const wallet = new Wallet(walletData);

            await wallet.save();

            req.flash('success', 'Wallet added successfully');

            return res.redirect('/admin/all-wallets');

        } catch (error) {

            console.error('ADD WALLET ERROR:', error);

            if (req.files) {

                const uploadedFiles = Object.values(req.files).flat();

                for (const file of uploadedFiles) {

                    try {

                        if (fs.existsSync(file.path)) {
                            fs.unlinkSync(file.path);
                        }

                    } catch (unlinkError) {

                        console.error(
                            'Failed to delete temp file:',
                            unlinkError
                        );
                    }
                }
            }

            req.flash('error', 'Failed to add wallet');

            return res.redirect('/admin/add-wallet');
        }
    }
);

module.exports = router;

router.get('/edit-wallet/:id', async (req, res) => {
  try {
    const wallet = await Wallet.findById(req.params.id);
    res.render('admin/edit-wallet', { wallet });
  } catch (error) {
    console.error(error);
    res.redirect('/admin/all-wallets');
  }
});

router.post(
    '/edit-wallet/:id',
    upload.fields([
        { name: 'btc_image', maxCount: 1 },
        { name: 'eth_image', maxCount: 1 },
        { name: 'usdt_image', maxCount: 1 },
        { name: 'usdc_image', maxCount: 1 },
        { name: 'cashapp_image', maxCount: 1 },
        { name: 'paypal_image', maxCount: 1 }
    ]),
    async (req, res) => {
        try {

            const wallet = await Wallet.findById(req.params.id);

            if (!wallet) {
                req.flash('error', 'Wallet not found');
                return res.redirect('/admin/all-wallets');
            }

            const {
                btc_address,
                eth_address,
                usdt_address,
                usdc_address,
                cashapp,
                paypal
            } = req.body;

            wallet.btc_address = btc_address || wallet.btc_address;
            wallet.eth_address = eth_address || wallet.eth_address;
            wallet.usdt_address = usdt_address || wallet.usdt_address;
            wallet.usdc_address = usdc_address || wallet.usdc_address;
            wallet.cashapp = cashapp || wallet.cashapp;
            wallet.paypal = paypal || wallet.paypal;

            if (req.files) {

                // BTC
                if (req.files.btc_image && req.files.btc_image[0]) {

                    const result = await cloudinary.uploader.upload(
                        req.files.btc_image[0].path,
                        {
                            folder: 'wallets'
                        }
                    );

                    wallet.btc_image = result.secure_url;

                    fs.unlinkSync(req.files.btc_image[0].path);
                }

                // ETH
                if (req.files.eth_image && req.files.eth_image[0]) {

                    const result = await cloudinary.uploader.upload(
                        req.files.eth_image[0].path,
                        {
                            folder: 'wallets'
                        }
                    );

                    wallet.eth_image = result.secure_url;

                    fs.unlinkSync(req.files.eth_image[0].path);
                }

                // USDT
                if (req.files.usdt_image && req.files.usdt_image[0]) {

                    const result = await cloudinary.uploader.upload(
                        req.files.usdt_image[0].path,
                        {
                            folder: 'wallets'
                        }
                    );

                    wallet.usdt_image = result.secure_url;

                    fs.unlinkSync(req.files.usdt_image[0].path);
                }

                // USDC
                if (req.files.usdc_image && req.files.usdc_image[0]) {

                    const result = await cloudinary.uploader.upload(
                        req.files.usdc_image[0].path,
                        {
                            folder: 'wallets'
                        }
                    );

                    wallet.usdc_image = result.secure_url;

                    fs.unlinkSync(req.files.usdc_image[0].path);
                }

                // CashApp
                if (req.files.cashapp_image && req.files.cashapp_image[0]) {

                    const result = await cloudinary.uploader.upload(
                        req.files.cashapp_image[0].path,
                        {
                            folder: 'wallets'
                        }
                    );

                    wallet.cashapp_image = result.secure_url;

                    fs.unlinkSync(req.files.cashapp_image[0].path);
                }

                // PayPal
                if (req.files.paypal_image && req.files.paypal_image[0]) {

                    const result = await cloudinary.uploader.upload(
                        req.files.paypal_image[0].path,
                        {
                            folder: 'wallets'
                        }
                    );

                    wallet.paypal_image = result.secure_url;

                    fs.unlinkSync(req.files.paypal_image[0].path);
                }
            }

            await wallet.save();

            req.flash('success', 'Wallet updated successfully');

            return res.redirect('/admin/all-wallets');

        } catch (error) {

            console.error('Error updating wallet:', error);

            req.flash('error', 'Error updating wallet');

            return res.redirect(`/admin/edit-wallet/${req.params.id}`);
        }
    }
);

router.post('/delete-wallet/:id', async (req, res) => {
  try {
    await Wallet.findByIdAndDelete(req.params.id);
    res.redirect('/admin/all-wallets');
  } catch (error) {
    console.error(error);
    res.redirect('/admin/all-wallets');
  }
});

module.exports = router;