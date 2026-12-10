// Content for the public landing page (/), in English and Hindi.
//
// DRAFT: dates, places and descriptions below were written from general sources and
// must be checked by the community before launch. Edit the text here; the layout in
// Component/Landing.jsx does not need to change.
//
// Photos: the ones below come from Wikimedia Commons under Creative Commons licences, which
// require the credit shown in the page footer (PHOTO_CREDITS). To use your own photos, put files
// in public/landing/ (for example public/landing/semarkhedi-ji.jpg) and set
// `image: '/landing/semarkhedi-ji.jpg'` on that place. Places without a photo show a styled card.

export const PHOTOS = {
    nisai: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8b/NisaiJiBina.jpg/960px-NisaiJiBina.jpg',
    betwaAshoknagar: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/Betwa_in_Ashoknagar.JPG/1920px-Betwa_in_Ashoknagar.JPG',
    betwa: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/78/1_Betwa_River_Madhya_Pradesh_India.jpg/1280px-1_Betwa_River_Madhya_Pradesh_India.jpg',
};

export const PHOTO_CREDITS = [
    { what: 'Nisai Ji', author: 'Adarshkothia', license: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:NisaiJiBina.jpg' },
    { what: 'Betwa near Ashoknagar', author: 'PankajSaksena', license: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:Betwa_in_Ashoknagar.JPG' },
    { what: 'Betwa river', author: 'Manuel Menal', license: 'CC BY-SA 2.0', url: 'https://commons.wikimedia.org/wiki/File:1_Betwa_River_Madhya_Pradesh_India.jpg' },
];

export const landingContent = {
    en: {
        hero: {
            kicker: 'Taran Samaj',
            title: 'Shri Guru Taran Taran Swami',
            subtitle:
                'A 15th-century saint of central India who taught that the soul itself is the path: look within, know yourself, and live by that knowledge.',
        },
        biography: {
            title: 'His life',
            paragraphs: [
                'Acharya Shri Jin Taran Taran Swami was born in 1448 CE at Pushpavati, today Bilahari near Katni in Madhya Pradesh. From an early age he was drawn to study and reflection, and he spent long years of learning and sadhana at Semarkhedi, near Sironj.',
                'He renounced household life and devoted himself to self-realisation. His message was simple and direct: liberation does not come from outer ritual, but from knowing one\'s own pure soul. He welcomed seekers from every background, without distinction of caste.',
                'He set down his teaching in fourteen granths. In Taran chaityalayas these scriptures rest on the vedi in place of an idol, a practice the community keeps to this day. He took samadhi in 1515 CE at Nisai Ji, on the banks of the Betwa.',
            ],
        },
        journey: {
            title: 'Journey',
            subtitle: 'Places and moments that shaped his path',
            steps: [
                { year: '1448', title: 'Birth at Pushpavati', text: 'Born at Pushpavati (Bilahari), near Katni.' },
                { year: 'Youth', title: 'Study at Semarkhedi', text: 'Years of study, reflection and sadhana near Sironj.' },
                { year: 'Diksha', title: 'Renunciation', text: 'Leaves household life to seek the self.' },
                { year: 'Teaching', title: 'Fourteen granths', text: 'Composes the granths and travels, gathering followers from every community.' },
                { year: 'Sadhana', title: 'Meditation at Sukhauni', text: 'Deep meditation in the forests of Sukhauni.' },
                { year: '1515', title: 'Samadhi at Nisai Ji', text: 'Takes samadhi at Malhargarh, Nisai Ji, on the Betwa.' },
            ],
        },
        teachings: {
            title: 'The fourteen granths',
            subtitle: 'Grouped in five "mat" (streams of teaching)',
            groups: [
                { name: 'Vichar Mat', books: ['Malarohan', 'Pandit Puja', 'Kamal Battisi'] },
                { name: 'Achar Mat', books: ['Shravakachar'] },
                { name: 'Saar Mat', books: ['Gyan Samuchchay Saar', 'Upadesh Shuddh Saar', 'Tribhangi Saar'] },
                { name: 'Mamal Mat', books: ['Chaubis Thana', 'Mamal Pahud'] },
                { name: 'Keval Mat', books: ['Khatika Vishesh', 'Siddh Swabhav', 'Sunn Swabhav', 'Chhadmasth Vani', 'Nam Mala'] },
            ],
        },
        tirth: {
            title: 'Tirth kshetra',
            subtitle: 'Sacred places linked with Shri Guru Taran Taran Swami',
        },
        places: [
            {
                id: 'nisai-ji',
                name: 'Shri Nisai Ji',
                place: 'Malhargarh, Ashoknagar district, MP',
                text: 'Samadhi sthal on the banks of the Betwa. The main pilgrimage of the Taran Samaj, with a large annual mela.',
                mapQuery: 'Nisai Ji Malhargarh Mungaoli Madhya Pradesh',
                image: PHOTOS.nisai,
            },
            {
                id: 'semarkhedi-ji',
                name: 'Shri Semarkhedi Ji',
                place: 'Near Sironj, Vidisha district, MP',
                text: 'Where he spent years of study and sadhana.',
                mapQuery: 'Semarkhedi Sironj Madhya Pradesh',
                image: null,
            },
            {
                id: 'sukhauni-ji',
                name: 'Shri Sukhauni Ji',
                place: 'Ashoknagar district, MP',
                text: 'Place of his deep meditation.',
                mapQuery: 'Sukhauni Ji Ashoknagar Madhya Pradesh',
                image: null,
            },
            {
                id: 'bilahari-ji',
                name: 'Shri Bilahari Ji (Pushpavati)',
                place: 'Near Katni, MP',
                text: 'Janm sthal, his birthplace.',
                mapQuery: 'Bilahari Katni Madhya Pradesh',
                image: null,
            },
        ],
    },

    hi: {
        hero: {
            kicker: 'तारण समाज',
            title: 'श्री गुरु तारण तरण स्वामी',
            subtitle:
                'मध्य भारत के पंद्रहवीं सदी के संत, जिन्होंने सिखाया कि आत्मा ही मार्ग है: भीतर देखो, स्वयं को जानो, और उसी ज्ञान से जियो।',
        },
        biography: {
            title: 'जीवन परिचय',
            paragraphs: [
                'आचार्य श्री जिन तारण तरण स्वामी का जन्म सन् 1448 में पुष्पावती, आज के बिलहरी (कटनी, मध्य प्रदेश) में हुआ। बचपन से ही उनका मन अध्ययन और चिंतन में लगता था, और उन्होंने सिरोंज के पास सेमरखेड़ी में लंबे समय तक अध्ययन और साधना की।',
                'उन्होंने गृहस्थ जीवन त्यागकर आत्म-साधना को अपना जीवन बना लिया। उनका संदेश सरल और सीधा था: मुक्ति बाहरी क्रियाकांड से नहीं, अपनी शुद्ध आत्मा को जानने से मिलती है। उन्होंने बिना जाति-भेद के हर साधक को अपनाया।',
                'उन्होंने अपनी शिक्षा चौदह ग्रंथों में लिखी। तारण चैत्यालयों में वेदी पर प्रतिमा के स्थान पर यही ग्रंथ विराजमान होते हैं, और समाज आज भी यह परंपरा निभाता है। सन् 1515 में बेतवा के तट पर निसई जी में उन्होंने समाधि ली।',
            ],
        },
        journey: {
            title: 'जीवन यात्रा',
            subtitle: 'वे स्थान और क्षण जिन्होंने उनका मार्ग बनाया',
            steps: [
                { year: '1448', title: 'पुष्पावती में जन्म', text: 'कटनी के पास पुष्पावती (बिलहरी) में जन्म।' },
                { year: 'युवावस्था', title: 'सेमरखेड़ी में अध्ययन', text: 'सिरोंज के पास वर्षों तक अध्ययन, चिंतन और साधना।' },
                { year: 'दीक्षा', title: 'गृह त्याग', text: 'आत्म-खोज के लिए गृहस्थ जीवन का त्याग।' },
                { year: 'उपदेश', title: 'चौदह ग्रंथ', text: 'ग्रंथों की रचना और भ्रमण, हर समुदाय से अनुयायी जुड़े।' },
                { year: 'साधना', title: 'सूखौनी में ध्यान', text: 'सूखौनी के वनों में गहन ध्यान।' },
                { year: '1515', title: 'निसई जी में समाधि', text: 'बेतवा तट पर मल्हारगढ़, निसई जी में समाधि।' },
            ],
        },
        teachings: {
            title: 'चौदह ग्रंथ',
            subtitle: 'पाँच मतों (उपदेश धाराओं) में',
            groups: [
                { name: 'विचार मत', books: ['मालारोहण', 'पंडित पूजा', 'कमल बत्तीसी'] },
                { name: 'आचार मत', books: ['श्रावकाचार'] },
                { name: 'सार मत', books: ['ज्ञान समुच्चय सार', 'उपदेश शुद्ध सार', 'त्रिभंगी सार'] },
                { name: 'ममल मत', books: ['चौबीस ठाणा', 'ममल पाहुड़'] },
                { name: 'केवल मत', books: ['खातिका विशेष', 'सिद्ध स्वभाव', 'सुन्न स्वभाव', 'छद्मस्थ वाणी', 'नाम माला'] },
            ],
        },
        tirth: {
            title: 'तीर्थ क्षेत्र',
            subtitle: 'श्री गुरु तारण तरण स्वामी से जुड़े पवित्र स्थान',
        },
        places: [
            {
                id: 'nisai-ji',
                name: 'श्री निसई जी',
                place: 'मल्हारगढ़, अशोकनगर ज़िला, म.प्र.',
                text: 'बेतवा तट पर समाधि स्थल। तारण समाज का प्रमुख तीर्थ, जहाँ हर वर्ष बड़ा मेला लगता है।',
                mapQuery: 'Nisai Ji Malhargarh Mungaoli Madhya Pradesh',
                image: PHOTOS.nisai,
            },
            {
                id: 'semarkhedi-ji',
                name: 'श्री सेमरखेड़ी जी',
                place: 'सिरोंज के पास, विदिशा ज़िला, म.प्र.',
                text: 'जहाँ उन्होंने वर्षों अध्ययन और साधना की।',
                mapQuery: 'Semarkhedi Sironj Madhya Pradesh',
                image: null,
            },
            {
                id: 'sukhauni-ji',
                name: 'श्री सूखौनी जी',
                place: 'अशोकनगर ज़िला, म.प्र.',
                text: 'उनकी गहन ध्यान साधना का स्थान।',
                mapQuery: 'Sukhauni Ji Ashoknagar Madhya Pradesh',
                image: null,
            },
            {
                id: 'bilahari-ji',
                name: 'श्री बिलहरी जी (पुष्पावती)',
                place: 'कटनी के पास, म.प्र.',
                text: 'जन्म स्थल।',
                mapQuery: 'Bilahari Katni Madhya Pradesh',
                image: null,
            },
        ],
    },
};
