import type { LocalizedText } from '@/types';

export interface ChatIntent {
  id: string;
  keywords: readonly string[];
  reply: LocalizedText;
}

export const CHAT_INTENTS: readonly ChatIntent[] = [
  {
    id: 'brownSpot',
    keywords: ['brown spot', 'brownspot', 'දුඹුරු ලප', 'පත්‍ර ලප', 'பழுப்பு புள்ளி'],
    reply: {
      en: 'To control brown spot:\n• Use clean and healthy seed paddy.\n• Apply a recommended fungicide (e.g. Mancozeb) only if the disease spreads.\n• Maintain proper field drainage.\n• Use balanced fertilizer – brown spot is common in potassium-deficient soils.',
      si: 'දුඹුරු ලප රෝගය පාලනයට:\n• පිරිසිදු, නිරෝගී බීජ වී භාවිත කරන්න.\n• රෝගය පැතිරේ නම් පමණක් නිර්දේශිත දිලීර නාශකයක් (උදා: මැන්කොසෙබ්) යොදන්න.\n• කෙතේ නිසි ජලාපවහනය පවත්වා ගන්න.\n• සමබර පොහොර යොදන්න – පොටෑසියම් ඌනතාවය ඇති පසෙහි මෙම රෝගය බහුලයි.',
      ta: 'பழுப்பு புள்ளி நோயைக் கட்டுப்படுத்த:\n• சுத்தமான, ஆரோக்கியமான விதை நெல்லைப் பயன்படுத்துங்கள்.\n• நோய் பரவினால் மட்டும் பரிந்துரைக்கப்பட்ட பூஞ்சைக்கொல்லியை (எ.கா. மன்கோசெப்) பயன்படுத்துங்கள்.\n• வயலில் சரியான வடிகால் வசதியைப் பேணுங்கள்.\n• சமச்சீரான உரம் இடுங்கள் – பொட்டாசியம் குறைபாடுள்ள மண்ணில் இந்நோய் அதிகம்.',
    },
  },
  {
    id: 'blast',
    keywords: ['blast', 'පාලුව', 'බ්ලාස්ට්', 'குலை நோய்', 'குலைநோய்'],
    reply: {
      en: 'Rice blast is a fungal disease that forms diamond-shaped spots on leaves and can break the panicle neck.\n• Avoid excess nitrogen fertilizer.\n• Grow resistant varieties recommended for your area.\n• Keep a steady water level in the field.\n• If it spreads, apply a recommended fungicide on the advice of your Agricultural Instructor.',
      si: 'කොළ පාලුව යනු පත්‍රවල දියමන්ති හැඩැති ලප ඇති කරන, කරලේ බෙල්ල කැඩීමට ද හේතු විය හැකි දිලීර රෝගයකි.\n• අධික නයිට්‍රජන් පොහොර යෙදීමෙන් වළකින්න.\n• ඔබගේ ප්‍රදේශයට නිර්දේශිත ප්‍රතිරෝධී ප්‍රභේද වගා කරන්න.\n• කෙතේ ස්ථාවර ජල මට්ටමක් පවත්වා ගන්න.\n• රෝගය පැතිරේ නම් කෘෂිකර්ම උපදේශකගේ උපදෙස් මත නිර්දේශිත දිලීර නාශකයක් යොදන්න.',
      ta: 'குலை நோய் இலைகளில் வைர வடிவப் புள்ளிகளை உருவாக்கும், கதிர்க் கழுத்தையும் உடைக்கக்கூடிய பூஞ்சை நோய்.\n• அதிக நைட்ரஜன் உரத்தைத் தவிர்க்கவும்.\n• உங்கள் பகுதிக்குப் பரிந்துரைக்கப்பட்ட எதிர்ப்புத்திறன் இனங்களைப் பயிரிடவும்.\n• வயலில் நிலையான நீர்மட்டத்தைப் பேணவும்.\n• பரவினால், விவசாயப் போதனாசிரியரின் ஆலோசனைப்படி பூஞ்சைக்கொல்லியைப் பயன்படுத்தவும்.',
    },
  },
  {
    id: 'bacterialBlight',
    keywords: ['bacterial', 'blight', 'අංගමාරය', 'බැක්ටීරියා', 'இலைக்கருகல்', 'பாக்டீரியா'],
    reply: {
      en: 'Bacterial leaf blight causes yellow, straw-coloured stripes from the leaf tips. There is no effective chemical cure, so focus on prevention:\n• Drain the field for a few days.\n• Avoid excess nitrogen.\n• Remove infected stubble and weeds after harvest.\n• Use resistant varieties next season.',
      si: 'බැක්ටීරියා කොළ අංගමාරය නිසා පත්‍ර අගින් කහ, පිදුරු පැහැ ඉරි ඇති වේ. ඵලදායී රසායනික ප්‍රතිකාරයක් නොමැති බැවින් වැළැක්වීම වැදගත්:\n• දින කිහිපයකට කෙතෙන් ජලය ඉවත් කරන්න.\n• අධික නයිට්‍රජන් යෙදීමෙන් වළකින්න.\n• අස්වැන්නෙන් පසු ආසාදිත ඉපනැලි සහ වල් පැළ ඉවත් කරන්න.\n• ඊළඟ කන්නයේ ප්‍රතිරෝධී ප්‍රභේද භාවිත කරන්න.',
      ta: 'பாக்டீரியா இலைக்கருகல் இலை நுனிகளில் மஞ்சள், வைக்கோல் நிறக் கோடுகளை ஏற்படுத்தும். பயனுள்ள இரசாயனச் சிகிச்சை இல்லாததால் தடுப்பே முக்கியம்:\n• சில நாட்களுக்கு வயலில் நீரை வடிக்கவும்.\n• அதிக நைட்ரஜனைத் தவிர்க்கவும்.\n• அறுவடைக்குப் பின் பாதிக்கப்பட்ட அடிக்கட்டைகளையும் களைகளையும் அகற்றவும்.\n• அடுத்த பருவத்தில் எதிர்ப்புத்திறன் இனங்களைப் பயன்படுத்தவும்.',
    },
  },
  {
    id: 'pests',
    keywords: ['planthopper', 'bph', 'pest', 'insect', 'කීඩෑවා', 'කෘමි', 'පළිබෝධ', 'தத்துப்பூச்சி', 'பூச்சி'],
    reply: {
      en: 'For brown planthopper and other paddy pests:\n• Inspect the base of plants weekly.\n• Avoid excess nitrogen and very dense planting.\n• Drain the field for 3–4 days when numbers rise.\n• Use insecticides only when the economic threshold is reached, as advised by your Agricultural Instructor.',
      si: 'දුඹුරු පැල කීඩෑවා සහ අනෙකුත් වී පළිබෝධ සඳහා:\n• සතිපතා පැළවල පාදම පරීක්ෂා කරන්න.\n• අධික නයිට්‍රජන් සහ ඉතා ඝන සිටුවීම වළක්වන්න.\n• ගහනය වැඩි වන විට දින 3–4ක් කෙතෙන් ජලය ඉවත් කරන්න.\n• කෘෂිකර්ම උපදේශකගේ උපදෙස් පරිදි ආර්ථික සීමාවට ළඟා වූ විට පමණක් කෘමිනාශක භාවිත කරන්න.',
      ta: 'பழுப்புத் தத்துப்பூச்சி மற்றும் பிற நெல் பூச்சிகளுக்கு:\n• வாரந்தோறும் பயிர்களின் அடிப்பகுதியைச் சோதிக்கவும்.\n• அதிக நைட்ரஜன் மற்றும் மிக நெருக்கமான நடவைத் தவிர்க்கவும்.\n• எண்ணிக்கை அதிகரிக்கும் போது 3–4 நாட்கள் வயலில் நீரை வடிக்கவும்.\n• விவசாயப் போதனாசிரியர் ஆலோசனைப்படி பொருளாதார வரம்பை அடைந்தால் மட்டும் பூச்சிக்கொல்லி பயன்படுத்தவும்.',
    },
  },
  {
    id: 'urea',
    keywords: ['urea', 'nitrogen', 'යූරියා', 'නයිට්‍රජන්', 'யூரியா', 'நைட்ரஜன்'],
    reply: {
      en: 'Urea (nitrogen) is usually applied in split doses rather than all at once:\n• A small basal dose at final land preparation.\n• Top dressings at tillering and at panicle initiation.\n• Drain excess water before applying and re-irrigate after 2–3 days.\n• Do not apply urea after flowering.\nUse the Fertilizer Calculator in this app for sample quantities, and follow Department of Agriculture recommendations.',
      si: 'යූරියා (නයිට්‍රජන්) සාමාන්‍යයෙන් එකවර නොව කොටස් වශයෙන් යොදයි:\n• අවසාන බිම් සැකසීමේදී කුඩා මූලික මාත්‍රාවක්.\n• පඳුරු දැමීමේදී සහ කරල් ආරම්භයේදී මතුපිට පොහොර ලෙස.\n• යෙදීමට පෙර අතිරික්ත ජලය ඉවත් කර දින 2–3කට පසු නැවත ජලය සපයන්න.\n• මල් පිපීමෙන් පසු යූරියා යොදන්න එපා.\nසාම්පල ප්‍රමාණ සඳහා මෙම යෙදුමේ පොහොර ගණකය භාවිත කර, කෘෂිකර්ම දෙපාර්තමේන්තු නිර්දේශ අනුගමනය කරන්න.',
      ta: 'யூரியா (நைட்ரஜன்) பொதுவாக ஒரே தடவையில் அல்லாமல் பிரித்து இடப்படும்:\n• இறுதி நிலம் தயார்படுத்தலில் சிறிய அடியுர அளவு.\n• தூர் கட்டும் போதும் கதிர் உருவாகும் போதும் மேலுரமாக.\n• இடுவதற்கு முன் மேலதிக நீரை வடித்து, 2–3 நாட்களில் மீண்டும் நீர் பாய்ச்சவும்.\n• பூத்த பின் யூரியா இட வேண்டாம்.\nமாதிரி அளவுகளுக்கு இச்செயலியின் உரக் கணிப்பானைப் பயன்படுத்தி, விவசாயத் திணைக்களப் பரிந்துரைகளைப் பின்பற்றவும்.',
    },
  },
  {
    id: 'fertilizer',
    keywords: ['fertilizer', 'fertiliser', 'tsp', 'mop', 'potash', 'compost', 'manure', 'පොහොර', 'உரம்', 'உரத்', 'உரங்', 'பொட்டாஷ்', 'கூட்டெரு'],
    reply: {
      en: 'General fertilizer guidance for paddy:\n• Apply TSP and MOP as a basal dose during final land preparation.\n• Apply urea as top dressings at tillering and panicle initiation.\n• Add well-decomposed organic manure to improve the soil.\n• A soil test gives the most accurate requirement.\nTry the Fertilizer Calculator for sample quantities for your field.',
      si: 'වී සඳහා සාමාන්‍ය පොහොර උපදෙස්:\n• අවසාන බිම් සැකසීමේදී TSP සහ MOP මූලික පොහොර ලෙස යොදන්න.\n• පඳුරු දැමීමේදී සහ කරල් ආරම්භයේදී යූරියා මතුපිට පොහොර ලෙස යොදන්න.\n• පස වැඩිදියුණු කිරීමට හොඳින් දිරාපත් වූ කාබනික පොහොර එක් කරන්න.\n• පාංශු පරීක්ෂණයකින් නිවැරදිම අවශ්‍යතාව දැනගත හැක.\nඔබගේ කෙතට සාම්පල ප්‍රමාණ සඳහා පොහොර ගණකය උත්සාහ කරන්න.',
      ta: 'நெல்லுக்கான பொதுவான உர வழிகாட்டல்:\n• இறுதி நிலம் தயார்படுத்தலில் TSP மற்றும் MOP ஐ அடியுரமாக இடவும்.\n• தூர் கட்டுதல் மற்றும் கதிர் உருவாக்கத்தில் யூரியாவை மேலுரமாக இடவும்.\n• மண்ணை மேம்படுத்த நன்கு மக்கிய சேதன உரத்தைச் சேர்க்கவும்.\n• மண் பரிசோதனை மிகச் சரியான தேவையைத் தரும்.\nஉங்கள் வயலுக்கான மாதிரி அளவுகளுக்கு உரக் கணிப்பானை முயற்சிக்கவும்.',
    },
  },
  {
    id: 'varieties',
    keywords: ['variety', 'varieties', 'seed', 'bg ', 'ප්‍රභේද', 'වී වර්ග', 'බීජ', 'இனம்', 'இனங்', 'வகை', 'விதை'],
    reply: {
      en: 'Choose a variety based on the season, water availability and your district:\n• Short-duration (about 3 months) varieties such as Bg 300 suit Yala or areas with limited water.\n• 3½-month varieties such as Bg 352 and Bg 358 are widely grown in Maha.\n• Always use certified seed paddy.\nYour nearest Agrarian Services Centre can confirm the best variety for your area.',
      si: 'කන්නය, ජල ලබාගැනීමේ හැකියාව සහ ඔබගේ දිස්ත්‍රික්කය අනුව ප්‍රභේදය තෝරන්න:\n• Bg 300 වැනි කෙටි කාලීන (මාස 3ක් පමණ) ප්‍රභේද යල කන්නයට හෝ ජලය සීමිත ප්‍රදේශවලට සුදුසුයි.\n• Bg 352, Bg 358 වැනි මාස 3½ ප්‍රභේද මහ කන්නයේ බහුලව වගා කෙරේ.\n• සෑම විටම සහතික කළ බීජ වී භාවිත කරන්න.\nඔබගේ ප්‍රදේශයට හොඳම ප්‍රභේදය ළඟම ගොවිජන සේවා මධ්‍යස්ථානයෙන් තහවුරු කරගන්න.',
      ta: 'பருவம், நீர் கிடைப்பு மற்றும் உங்கள் மாவட்டத்தைப் பொறுத்து இனத்தைத் தேர்ந்தெடுக்கவும்:\n• Bg 300 போன்ற குறுகிய கால (சுமார் 3 மாத) இனங்கள் சிறுபோகத்துக்கு அல்லது நீர் குறைந்த பகுதிகளுக்கு ஏற்றவை.\n• Bg 352, Bg 358 போன்ற 3½ மாத இனங்கள் பெரும்போகத்தில் பரவலாகப் பயிரிடப்படுகின்றன.\n• எப்போதும் சான்றளிக்கப்பட்ட விதை நெல்லைப் பயன்படுத்தவும்.\nஉங்கள் பகுதிக்கு ஏற்ற இனத்தை அருகிலுள்ள கமநல சேவை நிலையத்தில் உறுதிப்படுத்தவும்.',
    },
  },
  {
    id: 'fieldManagement',
    keywords: ['water', 'irrigat', 'drain', 'weed', 'field', 'land preparation', 'ජලය', 'වතුර', 'වල් පැළ', 'කෙත', 'කුඹුර', 'நீர', 'தண்ணீர', 'களை', 'வயல'],
    reply: {
      en: 'Good field management for paddy:\n• Level the field well during land preparation.\n• Keep 2–5 cm of water after crop establishment.\n• Drain the field before fertilizer top dressing.\n• Control weeds within the first 3–4 weeks.\n• Drain the field about 2 weeks before harvest.',
      si: 'වී සඳහා හොඳ කෙත් කළමනාකරණය:\n• බිම් සැකසීමේදී කෙත හොඳින් මට්ටම් කරන්න.\n• බෝගය පිහිටුවීමෙන් පසු සෙ.මී. 2–5 ජලය තබන්න.\n• මතුපිට පොහොර යෙදීමට පෙර ජලය ඉවත් කරන්න.\n• පළමු සති 3–4 තුළ වල් පැළ පාලනය කරන්න.\n• අස්වනු නෙළීමට සති 2කට පමණ පෙර කෙතෙන් ජලය ඉවත් කරන්න.',
      ta: 'நெல்லுக்கான சிறந்த வயல் முகாமைத்துவம்:\n• நிலம் தயார்படுத்தலின் போது வயலை நன்கு சமப்படுத்தவும்.\n• பயிர் நிலைபெற்ற பின் 2–5 செ.மீ. நீரைப் பேணவும்.\n• மேலுரம் இடுவதற்கு முன் நீரை வடிக்கவும்.\n• முதல் 3–4 வாரங்களுக்குள் களைகளைக் கட்டுப்படுத்தவும்.\n• அறுவடைக்கு சுமார் 2 வாரங்களுக்கு முன் வயலில் நீரை வடிக்கவும்.',
    },
  },
  {
    id: 'thanks',
    keywords: ['thank', 'ස්තූතියි', 'ස්තුතියි', 'நன்றி'],
    reply: {
      en: "You're welcome! Feel free to ask any other farming question.",
      si: 'ඔබට සාදරයෙන්! වෙනත් ඕනෑම ගොවිතැන් ප්‍රශ්නයක් අසන්න.',
      ta: 'மகிழ்ச்சி! வேறு ஏதேனும் விவசாயக் கேள்வி இருந்தால் கேளுங்கள்.',
    },
  },
  {
    id: 'greeting',
    keywords: ['hello', 'hi', 'hey', 'ආයුබෝවන්', 'හලෝ', 'வணக்கம்', 'ஹலோ'],
    reply: {
      en: 'Hello! Ask me about paddy diseases, pests, fertilizer use, varieties or field management.',
      si: 'ආයුබෝවන්! වී රෝග, පළිබෝධ, පොහොර භාවිතය, ප්‍රභේද හෝ කෙත් කළමනාකරණය ගැන මගෙන් අසන්න.',
      ta: 'வணக்கம்! நெல் நோய்கள், பூச்சிகள், உரப் பயன்பாடு, இனங்கள் அல்லது வயல் முகாமைத்துவம் பற்றிக் கேளுங்கள்.',
    },
  },
];

export const FALLBACK_REPLY: LocalizedText = {
  en: "I'm not sure about that yet. I can help with paddy diseases (brown spot, blast, bacterial leaf blight), pests, fertilizer use, paddy varieties and field management. Try asking about one of these topics.",
  si: 'ඒ ගැන මට තවම විශ්වාස නැත. වී රෝග (දුඹුරු ලප, කොළ පාලුව, බැක්ටීරියා කොළ අංගමාරය), පළිබෝධ, පොහොර භාවිතය, වී ප්‍රභේද සහ කෙත් කළමනාකරණය ගැන මට උදව් කළ හැක. මෙම මාතෘකාවලින් එකක් ගැන අසන්න.',
  ta: 'அதைப் பற்றி எனக்கு இன்னும் உறுதியாகத் தெரியவில்லை. நெல் நோய்கள் (பழுப்பு புள்ளி, குலை நோய், பாக்டீரியா இலைக்கருகல்), பூச்சிகள், உரப் பயன்பாடு, நெல் இனங்கள் மற்றும் வயல் முகாமைத்துவம் பற்றி உதவ முடியும். இவற்றில் ஒன்றைப் பற்றிக் கேளுங்கள்.',
};
