const { Telegraf, Markup } = require('telegraf');
const axios = require('axios');
const gTTS = require('node-gtts');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Инициализация бота
const bot = new Telegraf(process.env.BOT_TOKEN);

// Настройки пользователей
const userPrefs = new Map();

// Доступные языки
const LANGUAGES = {
    '🇬🇧 Английский': 'en',
    '🇷🇺 Русский': 'ru',
    '🇺🇿 Узбекский': 'uz',
    '🇫🇷 Французский': 'fr',
    '🇩🇪 Немецкий': 'de',
};

const LANG_NAMES = {
    en: '🇬🇧 Английский',
    ru: '🇷🇺 Русский',
    uz: '🇺🇿 Узбекский',
    fr: '🇫🇷 Французский',
    de: '🇩🇪 Немецкий',
};

// Главное меню
const mainKeyboard = Markup.keyboard([
    ['🇬🇧 Английский', '🇷🇺 Русский'],
    ['🇺🇿 Узбекский', '🇫🇷 Французский'],
    ['🇩🇪 Немецкий', '📄 Показать язык'],
    ['📩 Контакт с создателем', '♻️ Перезапустить бота']
]).resize();

// Старт
bot.start((ctx) => {
    userPrefs.set(ctx.chat.id, { lang: 'en' });
    ctx.reply('👋 Привет! Я бот-переводчик.\nВыберите язык и отправьте текст для перевода.', mainKeyboard);
});

// Перезапуск
bot.hears('♻️ Перезапустить бота', (ctx) => {
    userPrefs.set(ctx.chat.id, { lang: 'en' });
    ctx.reply('♻️ Бот перезапущен. Язык по умолчанию: 🇬🇧 Английский.', mainKeyboard);
});

// Контакт
bot.hears('📩 Контакт с создателем', (ctx) => {
    ctx.reply('📬 Напиши автору: @Solvxx1');
});

// Показать текущий язык
bot.hears('📄 Показать язык', (ctx) => {
    const prefs = userPrefs.get(ctx.chat.id) || { lang: 'en' };
    const langName = LANG_NAMES[prefs.lang] || prefs.lang;
    ctx.reply(`📘 Текущий язык перевода: ${langName}`);
});

// Смена языка
bot.hears(Object.keys(LANGUAGES), (ctx) => {
    const lang = LANGUAGES[ctx.message.text];
    const prefs = userPrefs.get(ctx.chat.id) || { lang: 'en' };
    prefs.lang = lang;
    userPrefs.set(ctx.chat.id, prefs);
    ctx.reply(`✅ Язык установлен: ${ctx.message.text}`);
});

// Перевод и озвучка
bot.on('text', async (ctx) => {
    const text = ctx.message.text;

    const skip = [
        ...Object.keys(LANGUAGES),
        '📄 Показать язык',
        '📩 Контакт с создателем',
        '♻️ Перезапустить бота'
    ];
    if (skip.includes(text)) return;

    const prefs = userPrefs.get(ctx.chat.id) || { lang: 'en' };

    try {
        // Перевод
        const response = await axios.get('https://translate.googleapis.com/translate_a/single', {
            params: {
                client: 'gtx',
                sl: 'auto',
                tl: prefs.lang,
                dt: 't',
                q: text
            }
        });

        const translatedText = response.data[0][0][0];
        ctx.reply(`🔁 Перевод (${LANG_NAMES[prefs.lang]}):\n${translatedText}`);

        // Озвучка
        const tts = gTTS(prefs.lang);
        const filePath = path.join(__dirname, `voice_${ctx.chat.id}.mp3`);

        tts.save(filePath, translatedText, async () => {
            try {
                await ctx.replyWithVoice({ source: fs.createReadStream(filePath) });
                fs.unlinkSync(filePath);
            } catch (err) {
                console.error('❌ Ошибка при отправке голосового:', err.message);
            }
        });

    } catch (error) {
        console.error('❌ Ошибка при переводе или озвучке:', error.message);
        ctx.reply('❌ Ошибка при переводе или озвучке.');
    }
});

// Запуск
bot.launch();
