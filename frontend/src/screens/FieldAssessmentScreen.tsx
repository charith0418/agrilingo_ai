import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Alert, Animated, Easing, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useAppTheme, type ThemeColors } from '@/context/ThemeContext';
import { useTranslation } from '@/context/LanguageContext';
import { useSession } from '@/context/SessionContext';
import { prepareVisitAssessment, clearVisitAssessment } from '@/services/visitAssessmentDraft';
import { analyzeFieldSamples, FieldAssessmentError, type FieldGuidanceGroup } from '@/services/fieldAssessmentApi';
import FieldLocationSelector from '@/components/assessment/FieldLocationSelector';
import { EMPTY_FIELD_LOCATION, type FieldLocation, type FieldPin } from '@/services/locationService';

const FIELD_IMAGE = require('../assets/paddy-field.jpg');
type Mode = 'quick' | 'detailed';
type Stage = 'vegetative' | 'tillering' | 'flowering' | 'maturity';
type Icon = keyof typeof Ionicons.glyphMap;
type Local = readonly [string, string, string];
type Point = { id: number; photos: string[]; observed: string; symptomatic: string };
type PhotoPrediction = { pointId: number; photoIndex: number; disease: string | null; severity: number | null };
export type FieldSurvey = { mode: Mode; name: string; location: string; fieldPin: FieldPin | null; areaHa: number | null; stage: Stage; notes: string; points: Point[]; language: 'en' | 'si' | 'ta' };
export type AssessmentAnalysis = {
  predictions: PhotoPrediction[];
  recommendations: string[];
  meanSeverity?: number | null;
  validSeverityCount?: number;
  advisorySeverityCount?: number;
  classificationCount?: number;
  observedIncidence?: number | null;
  diseaseNames?: Record<string, string>;
  guidanceUnavailable?: boolean;
  guidanceGroups?: FieldGuidanceGroup[];
};
type Props = { onClose?: () => void; onAnalyzeSamples?: (survey: FieldSurvey) => Promise<AssessmentAnalysis> };
const copy = {
 overview: ['About this condition','මෙම තත්ත්වය ගැන','இந்த நிலை பற்றி'],
 symptomsTitle: ['Symptoms to look for','හඳුනාගත හැකි රෝග ලක්ෂණ','கவனிக்க வேண்டிய அறிகுறிகள்'],
 causeTitle: ['Possible cause','විය හැකි හේතුව','சாத்தியமான காரணம்'],
 immediateTitle: ['What to do now','දැන් කළ යුතු දේ','இப்போது செய்ய வேண்டியது'],
 managementTitle: ['Crop care','වගාව රැකබලා ගැනීම','பயிர் பராமரிப்பு'],
 preventionTitle: ['Reduce future risk','ඉදිරියේදී රෝග අවදානම අඩු කරන්න','எதிர்கால ஆபத்தைக் குறைக்கவும்'],
 expertTitle: ['Expert advice','විශේෂඥ උපදෙස්','நிபுணர் ஆலோசனை'],
 predictedPhotos: ['Photo predictions','ඡායාරූප අනාවැකි','படக் கணிப்புகள்'],
 guidanceEmpty: ['No specific guidance available. Seek expert review.','විශේෂිත නිර්දේශ නැත. විශේෂඥ උපදෙස් ලබාගන්න.','குறிப்பிட்ட வழிகாட்டல் இல்லை. நிபுணர் ஆலோசனை பெறவும்.'],
 reviewNeeded: ['Further review needed','වැඩිදුර පරීක්ෂාව අවශ්‍යයි','மேலதிக ஆய்வு தேவை'],
 photoSample: ['Your submitted photo','ඔබ ලබාදුන් ඡායාරූපය','நீங்கள் சமர்ப்பித்த படம்'],

 quickPhotoRule: ['Add exactly 1 leaf photo at each of the five locations (5 total).','ස්ථාන පහෙන් එක් ස්ථානයකට එක් පත්‍ර ඡායාරූපයක් එක් කරන්න (මුළු ගණන 5).','ஐந்து இடங்களிலும் தலா ஒரு இலைப் படம் சேர்க்கவும் (மொத்தம் 5).'],
 detailedPhotoRule: ['Add exactly 3 leaf photos at each of the five locations (15 total).','ස්ථාන පහෙන් එක් ස්ථානයකට පත්‍ර ඡායාරූප 3ක් එක් කරන්න (මුළු ගණන 15).','ஐந்து இடங்களிலும் தலா 3 இலைப் படங்கள் சேர்க்கவும் (மொத்தம் 15).'],
 processingHelp: ['The server is analyzing each photo. This can take several minutes; keep the app open.','සේවාදායකය සෑම ඡායාරූපයක්ම විශ්ලේෂණය කරයි. මිනිත්තු කිහිපයක් ගත විය හැක. යෙදුම විවෘතව තබන්න.','சேவையகம் ஒவ்வொரு படத்தையும் ஆய்வு செய்கிறது. சில நிமிடங்கள் ஆகலாம்; செயலியைத் திறந்து வைக்கவும்.'],
 cancel: ['Cancel analysis','විශ්ලේෂණය අවලංගු කරන්න','பகுப்பாய்வை ரத்து செய்'],
 mean: ['Average leaf color change','පත්‍රවල වර්ණ වෙනස්වීමේ සාමාන්‍යය','இலை நிறமாற்றத்தின் சராசரி'],
 usable: ['Photos with usable color estimates','වර්ණ වෙනස ඇස්තමේන්තු කළ ඡායාරූප','நிறமாற்றம் மதிப்பிடப்பட்ட படங்கள்'],
 classified: ['Images classified','විශ්ලේෂිත ඡායාරූප','வகைப்படுத்தப்பட்ட படங்கள்'],
 partial: ['Some photos could not be classified. Missing predictions remain unavailable.','සමහර ඡායාරූප වර්ගීකරණය කළ නොහැකි විය. ඒවාට අනාවැකි ලබාදී නැත.','சில படங்களை வகைப்படுத்த முடியவில்லை. அவற்றுக்கு கணிப்புகள் இல்லை.'],
 severityWarning: ['AI experimental color estimate. Photos without a usable estimate are excluded. This is not confirmed disease severity or the affected portion of the field. Get expert advice.','මෙය AI පර්යේෂණාත්මක වර්ණ ඇස්තමේන්තුවකි. මිනුම් ලබාගත නොහැකි ඡායාරූප ඇතුළත් නැත. මෙය තහවුරු කළ රෝග තීව්‍රතාවක් හෝ ආසාදිත කුඹුරු ප්‍රමාණයක් නොවේ. විශේෂඥ උපදෙස් ලබාගන්න.','இது AI பரிசோதனை நிற மதிப்பீடு. மதிப்பிட முடியாத படங்கள் சேர்க்கப்படவில்லை. இது உறுதிப்படுத்தப்பட்ட நோய் தீவிரமோ பாதிக்கப்பட்ட வயல் பரப்போ அல்ல. நிபுணர் ஆலோசனை பெறுங்கள்.'],
 advisory: ['Estimates with color-evidence warnings','වර්ණ සාක්ෂි පිළිබඳ අනතුරු ඇඟවීම් ඇති ඇස්තමේන්තු','நிற ஆதார எச்சரிக்கையுள்ள மதிப்பீடுகள்'],
 guidanceUnavailable: ['Live disease guidance is unavailable. The AI results are still shown.','සජීවී රෝග නිර්දේශ ලබාගත නොහැක. AI ප්‍රතිඵල තවම පෙන්වයි.','நேரடி நோய் வழிகாட்டல் கிடைக்கவில்லை. AI முடிவுகள் தொடர்ந்து காட்டப்படுகின்றன.'],
 liveNote: ['Preliminary AI screening of submitted leaf photos. Seek agricultural advice before treatment.','ඉදිරිපත් කළ පත්‍ර ඡායාරූපවල මූලික AI පරීක්ෂාවකි. ප්‍රතිකාරයට පෙර කෘෂිකර්ම උපදෙස් ලබාගන්න.','சமர்ப்பிக்கப்பட்ட இலைப் படங்களின் ஆரம்ப AI பரிசோதனை. சிகிச்சைக்கு முன் விவசாய ஆலோசனையைப் பெறுங்கள்.'],
 remoteAction: ['Chat with a volunteer (free)','ස්වේච්ඡා උපදේශකයෙකු සමඟ කතා කරන්න (නොමිලේ)','தன்னார்வலருடன் உரையாடுங்கள் (இலவசம்)'],
 visitAction: ['Book a field visit (visit fee)','කෙත්බිම් සංචාරයක් වෙන්කරන්න (ගාස්තු සහිත)','வயல் பார்வையைப் பதிவு செய் (வருகைக் கட்டணம்)'],
 uploadSize: ['Each image must be at most 10 MB; combined photos must be at most 50 MB.','එක් ඡායාරූපයක් 10 MB ට වැඩි නොවිය යුතුය. සියල්ල 50 MB ට වැඩි නොවිය යුතුය.','ஒவ்வொரு படமும் 10 MB, மொத்தம் 50 MB ஐ மீறக்கூடாது.'],
 uploadFormat: ['Choose readable JPG, JPEG, PNG or WebP images.','කියවිය හැකි JPG, JPEG, PNG හෝ WebP ඡායාරූප තෝරන්න.','படிக்கக்கூடிய JPG, JPEG, PNG அல்லது WebP படங்களைத் தேர்வு செய்க.'],
 uploadValidation: ['Check the photo counts, image quality and plant counts.','ඡායාරූප ගණන, ඡායාරූප ගුණාත්මකභාවය හා පැළ ගණන පරීක්ෂා කරන්න.','பட எண்ணிக்கை, படத் தரம் மற்றும் செடி எண்ணிக்கையைச் சரிபார்க்கவும்.'],
 networkError: ['Cannot reach the assessment server. Check Wi-Fi and try again.','ඇගයීම් සේවාදායකයට සම්බන්ධ විය නොහැක. Wi-Fi පරීක්ෂා කරන්න.','மதிப்பீட்டு சேவையகத்துடன் இணைக்க முடியவில்லை. Wi-Fi ஐ சரிபார்க்கவும்.'],
 timeoutError: ['Assessment took too long. Please try again after the server finishes.','ඇගයීමට වැඩි කාලයක් ගත විය. සේවාදායකයේ වැඩ අවසන් වූ පසු නැවත උත්සාහ කරන්න.','மதிப்பீடு தாமதமானது. சேவையகம் முடித்த பின் மீண்டும் முயற்சிக்கவும்.'],
 configError: ['The assessment server address is not configured.','ඇගයීම් සේවාදායක ලිපිනය සකසා නැත.','மதிப்பீட்டு சேவையக முகவரி அமைக்கப்படவில்லை.'],

 reportLogin:['Sign in to get report','වාර්තාව ලබාගැනීමට පිවිසෙන්න','அறிக்கை பெற உள்நுழைக'], reportLoginHelp:['Sign in to download your PDF report. You can view the assessment without an account.','PDF වාර්තාව ලබාගැනීමට පිවිසෙන්න. ගිණුමක් නොමැතිව ඇගයීම බැලිය හැක.','PDF அறிக்கையைப் பெற உள்நுழைக. கணக்கின்றி மதிப்பீட்டைப் பார்க்கலாம்.'],
 autoName:['My Paddy Field','මගේ වී කෙත්බිම','என் நெல் வயல்'], autoLabel:['Automatically generated name','ස්වයංක්‍රීය කෙත්බිම් නාමය','தானாக உருவாக்கப்பட்ட பெயர்'], editName:['Edit name (optional)','නම වෙනස් කරන්න (විකල්ප)','பெயரை மாற்று (விருப்பம்)'], fieldDirections:['Field directions / landmark','කෙත්බිමට යන මාර්ගය / සලකුණ','வயலுக்கான வழி / அடையாளம்'], directionsRequired:['Confirm the field position or enter directions to the field before requesting a visit.','සංචාරයක් ඉල්ලීමට පෙර කෙත්බිමේ ස්ථානය තහවුරු කරන්න හෝ මාර්ග විස්තර ඇතුළත් කරන්න.','பார்வை கோருவதற்கு முன் வயல் இடத்தை உறுதிசெய்யவும் அல்லது வழியை உள்ளிடவும்.'], positionConfirmed:['Confirmed GPS pin attached','තහවුරු කළ GPS ස්ථානය අමුණා ඇත','உறுதிப்படுத்திய GPS இடம் இணைக்கப்பட்டுள்ளது'],
 title:['Field Assessment','ක්ෂේත්‍ර ඇගයීම','வயல் மதிப்பீடு'], choose:['Choose assessment type','ඇගයීම් වර්ගය තෝරන්න','மதிப்பீட்டு வகையைத் தேர்வு செய்'], quick:['Quick AI Assessment','ඉක්මන් AI ඇගයීම','விரைவு AI மதிப்பீடு'], quickHelp:['One photo from each of five locations (5 total). No plant counts required.','ස්ථාන පහෙන් එක් ඡායාරූපයක් බැගින් (මුළු ගණන 5). පැළ ගණන් කිරීම අවශ්‍ය නැත.','ஐந்து இடங்களில் தலா ஒரு படம் (மொத்தம் 5). செடிகளை எண்ணத் தேவையில்லை.'], detailed:['Detailed Field Assessment','සවිස්තර ක්ෂේත්‍ර ඇගයීම','விரிவான வயல் மதிப்பீடு'], detailedHelp:['Record plant counts and 3 leaf photos at each of five locations (15 total).','ස්ථාන පහෙන් පැළ ගණන් සහ පත්‍ර ඡායාරූප 3ක් බැගින් සටහන් කරන්න (මුළු ගණන 15).','ஐந்து இடங்களில் செடி எண்ணிக்கையையும் தலா 3 படங்களையும் பதிவு செய்க (மொத்தம் 15).'], field:['Field information','කෙත්බිම් තොරතුරු','வயல் தகவல்கள்'], name:['Field name','කෙත්බිමේ නම','வயலின் பெயர்'], location:['Town / field location','නගරය / කෙත්බිමේ ස්ථානය','ஊர் / வயல் இடம்'], area:['Field area (ha, optional)','භූමි ප්‍රමාණය (ha, විකල්ප)','பரப்பளவு (ha, விருப்பம்)'], stage:['Paddy growth stage','වී වගා අවධිය','நெல் வளர்ச்சி நிலை'], vegetative:['Vegetative','වර්ධන අවධිය','வளர்ச்சி'], tillering:['Tillering','පඳුරු දැමීම','தூர் விடுதல்'], flowering:['Flowering','මල් පිපීම','பூத்தல்'], maturity:['Maturity','පරිණත අවධිය','முதிர்ச்சி'], notes:['Notes (optional)','සටහන් (විකල්ප)','குறிப்புகள் (விருப்பம்)'], next:['Continue','ඉදිරියට','தொடரவும்'], back:['Back','ආපසු','பின்'], samples:['Guided sampling','මාර්ගෝපදේශිත සාම්පල','வழிகாட்டப்பட்ட மாதிரிகள்'], sampleHelp:['Use the suggested walking pattern. Select representative plants before checking symptoms; include healthy-looking leaves. Five locations are an initial screening protocol, not a validated field-wide survey.','යෝජිත ගමන් මාර්ගය අනුගමනය කරන්න. රෝග ලක්ෂණ බැලීමට පෙර නියෝජිත පැළ තෝරන්න; නිරෝගී පත්‍රද එක් කරන්න. ස්ථාන පහ මූලික පරීක්ෂාවක් පමණි.','பரிந்துரைக்கப்பட்ட பாதையைப் பின்பற்றவும். அறிகுறிகளைப் பார்ப்பதற்கு முன் பிரதிநிதிச் செடிகளைத் தேர்வு செய்து ஆரோக்கியமாகத் தோன்றும் இலைகளையும் சேர்க்கவும். ஐந்து இடங்கள் ஆரம்ப பரிசோதனை மட்டுமே.'], point:['Location','ස්ථානය','இடம்'], photo:['Leaf photos','පත්‍ර ඡායාරූප','இலைப் படங்கள்'], camera:['Camera','කැමරාව','கேமரா'], gallery:['Gallery','ගැලරිය','படத்தொகுப்பு'], remove:['Remove photo','ඡායාරූපය ඉවත් කරන්න','படத்தை அகற்று'], observed:['Plants inspected','පරීක්ෂා කළ පැළ','பரிசோதித்த செடிகள்'], symptomatic:['Plants with symptoms','රෝග ලක්ෂණ ඇති පැළ','அறிகுறியுள்ள செடிகள்'], photoRule:['Add 1–3 photos at every location.','සෑම ස්ථානයකම ඡායාරූප 1–3ක් එක් කරන්න.','ஒவ்வொரு இடத்திலும் 1–3 படங்களைச் சேர்க்கவும்.'], countsRule:['Enter valid whole-plant counts for every location. Symptomatic plants must not exceed inspected plants.','සෑම ස්ථානයකම නිවැරදි පැළ ගණන් ඇතුළත් කරන්න. රෝග ලක්ෂණ ඇති පැළ ගණන පරීක්ෂා කළ ගණනට වඩා වැඩි විය නොහැක.','ஒவ்வொரு இடத்திற்கும் சரியான முழு எண்களை உள்ளிடவும். அறிகுறியுள்ள செடிகள் பரிசோதித்த எண்ணிக்கையை மீறக்கூடாது.'], invalid:['Select a town and enter a valid area if provided.','නගරය තෝරන්න. වපසරිය ඇතුළත් කරන්නේ නම් එය නිවැරදි විය යුතුය.','ஊரைத் தேர்வு செய்யுங்கள். பரப்பளவை உள்ளிட்டால் அது சரியாக இருக்க வேண்டும்.'], review:['View assessment','ඇගයීම බලන්න','மதிப்பீட்டைக் காண்க'], analyze:['Analyze field photos','ඡායාරූප විශ්ලේෂණය','வயல் படங்களை ஆய்வு செய்'], processing:['Analyzing samples…','සාම්පල විශ්ලේෂණය කරමින්…','மாதிரிகள் ஆய்வு செய்யப்படுகின்றன…'], failed:['Unable to complete the request. Please try again.','ඉල්ලීම අසාර්ථකයි. නැවත උත්සාහ කරන්න.','கோரிக்கை தோல்வியுற்றது. மீண்டும் முயற்சிக்கவும்.'], permission:['Please allow camera or photo access.','කැමරා හෝ ඡායාරූප අවසර ලබාදෙන්න.','கேமரா அல்லது பட அணுகலை அனுமதிக்கவும்.'], webCamera:['Use Gallery on your computer.','පරිගණකයෙන් ගැලරිය භාවිත කරන්න.','கணினியில் படத்தொகுப்பைப் பயன்படுத்தவும்.'], summary:['Assessment report','ඇගයීම් වාර්තාව','மதிப்பீட்டு அறிக்கை'], offline:['AI analysis is not connected. No disease prediction has been generated.','AI සම්බන්ධ කර නැත. රෝග අනාවැකියක් ලබාදී නැත.','AI இணைக்கப்படவில்லை. நோய்க் கணிப்பு உருவாக்கப்படவில்லை.'], distribution:['Photo prediction distribution','ඡායාරූප අනාවැකි ව්‍යාප්තිය','படக் கணிப்புகளின் பகிர்வு'], unknown:['Uncertain / unavailable','අවිනිශ්චිත / ලබා ගත නොහැක','உறுதியற்றது / கிடைக்கவில்லை'], ratioNote:['Photo predictions are not a measurement of field area or plant incidence.','ඡායාරූප අනාවැකි කෙත්බිම් වපසරිය හෝ රෝගී පැළ ප්‍රතිශතය නොවේ.','படக் கணிப்புகள் வயல் பரப்பளவு அல்லது செடி பாதிப்பு விகிதம் அல்ல.'], incidence:['Observed symptomatic plants','රෝග ලක්ෂණ ඇති නිරීක්ෂිත පැළ','அறிகுறியுள்ள அவதானிக்கப்பட்ட செடிகள்'], incidenceNote:['Based on inspected plants only; not a confirmed diagnosis or whole-field estimate.','පරීක්ෂා කළ පැළ මත පමණි; තහවුරු කළ රෝග විනිශ්චයක් හෝ මුළු කෙත්බිමේ ඇස්තමේන්තුවක් නොවේ.','பரிசோதித்த செடிகளின் அடிப்படையில் மட்டுமே; உறுதியான நோயறிதல் அல்லது முழு வயல் கணிப்பு அல்ல.'], severity:['Experimental leaf discoloration','පර්යේෂණාත්මක පත්‍ර වර්ණ වෙනස','பரிசோதனை இலை நிறமாற்றம்'], guidance:['Care & Recommendations','රැකවරණය සහ නිර්දේශ','பராமரிப்பு மற்றும் பரிந்துரைகள்'], generic:['Keep recording symptoms. Ask a qualified agricultural officer to confirm uncertain symptoms before treatment.','රෝග ලක්ෂණ සටහන් කරන්න. ප්‍රතිකාරයට පෙර අවිනිශ්චිත ලක්ෂණ කෘෂිකර්ම නිලධාරියෙකුගෙන් තහවුරු කරගන්න.','அறிகுறிகளைப் பதிவு செய்யுங்கள். சிகிச்சைக்கு முன் சந்தேகமான அறிகுறிகளை விவசாய அதிகாரியிடம் உறுதிப்படுத்துங்கள்.'], visit:['Book a Consultation','උපදේශනයක් වෙන්කරගන්න','ஆலோசனை முன்பதிவு'], visitHelp:['Share your assessment with a suitable volunteer or agricultural officer.','ඔබේ ඇගයීම සුදුසු ස්වේච්ඡා සහායකයෙකු හෝ කෘෂිකර්ම නිලධාරියෙකු සමඟ බෙදාගන්න.','மதிப்பீட்டை பொருத்தமான தன்னார்வலர் அல்லது விவசாய அதிகாரியுடன் பகிரவும்.'], remote:['Remote guidance','දුරස්ථ උපදේශනය','தொலை ஆலோசனை'], physical:['Physical field visit','ක්ෂේත්‍ර සංචාරය','நேரடி வயல் பார்வை'], date:['Preferred date (YYYY-MM-DD)','කැමති දිනය (YYYY-MM-DD)','விரும்பும் தேதி (YYYY-MM-DD)'], morning:['Morning','පෙරවරු','காலை'], afternoon:['Afternoon','පස්වරු','பிற்பகல்'], consent:['I agree to share my assessment and field location with the assigned service provider.','පත් කළ සේවා සපයන්නා සමඟ ඇගයීම සහ කෙත්බිම් ස්ථානය බෙදාගැනීමට එකඟ වෙමි.','நியமிக்கப்பட்ட சேவை வழங்குநருடன் மதிப்பீடு மற்றும் வயல் இடத்தைப் பகிர ஒப்புக்கொள்கிறேன்.'], fee:['Any fee will be quoted before confirmation.','තහවුරු කිරීමට පෙර අදාළ ගාස්තු දැනුම් දෙනු ඇත.','உறுதிப்படுத்துவதற்கு முன் கட்டணம் தெரிவிக்கப்படும்.'], bookingOffline:['Booking service is not connected. This is a preview; no request is sent.','වෙන්කිරීම් සේවාව සම්බන්ධ නැත. මෙය පෙරදසුනක් පමණි; ඉල්ලීමක් යවන්නේ නැත.','முன்பதிவு சேவை இணைக்கப்படவில்லை. இது முன்னோட்டம்; கோரிக்கை அனுப்பப்படாது.'], signIn:['Sign in to request a visit','සංචාරයක් ඉල්ලීමට පිවිසෙන්න','பார்வை கோர உள்நுழைக'], submit:['Request appointment','වෙන්කිරීම ඉල්ලන්න','முன்பதிவைக் கோருக'], sent:['Request submitted — awaiting confirmation','ඉල්ලීම යවා ඇත — තහවුරු කිරීම අපේක්ෂාවෙන්','கோரிக்கை அனுப்பப்பட்டது — உறுதிப்படுத்தல் நிலுவையில்'], invalidDate:['Enter a valid future or current date and accept the sharing consent.','නිවැරදි දිනයක් සහ බෙදාගැනීමේ එකඟතාව ඇතුළත් කරන්න.','சரியான தேதி மற்றும் பகிர்வு ஒப்புதலை உள்ளிடவும்.'], export:['Export PDF','PDF ලබාගන්න','PDF ஏற்றுமதி'], webExport:['PDF export is currently available on mobile.','PDF ලබාගැනීම දැනට ජංගම යෙදුමෙන් පමණි.','PDF ஏற்றுமதி தற்போது மொபைலில் மட்டுமே.'], reset:['New assessment','නව ඇගයීම','புதிய மதிப்பீடு'], close:['Close','වසන්න','மூடு']
} as const satisfies Record<string, Local>;
type Key = keyof typeof copy;
const newPoints = (): Point[] => Array.from({length:5}, (_,i)=>({id:i+1,photos:[],observed:'',symptomatic:''}));
const positions = [{x:8,y:15},{x:29,y:70},{x:50,y:15},{x:71,y:70},{x:92,y:15}];
const clean = (v: string) => v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c] || c));
const countsValid = (p: Point) => /^\d+$/.test(p.observed) && /^\d+$/.test(p.symptomatic) && Number.isSafeInteger(+p.observed) && Number.isSafeInteger(+p.symptomatic) && +p.observed > 0 && +p.symptomatic <= +p.observed;

export default function FieldAssessmentScreen({onClose,onAnalyzeSamples}:Props) {
 const router=useRouter(); const {colors:C,dark}=useAppTheme(); const {language}=useTranslation(); const {user,status}=useSession(); const s=useMemo(()=>styles(C),[C]);
 const t=(k:Key)=>copy[k][language==='si'?1:language==='ta'?2:0];
 const [step,setStep]=useState(0); const [mode,setMode]=useState<Mode>('quick'); const [name,setName]=useState(''); const [editName,setEditName]=useState(false); const [fieldLocation,setFieldLocation]=useState<FieldLocation>(EMPTY_FIELD_LOCATION); const location=fieldLocation.town; const generatedName=location ? `${location} · ${t('autoName')}` : t('autoName'); const fieldName=name.trim()||generatedName; const [area,setArea]=useState(''); const [stage,setStage]=useState<Stage>('tillering'); const [notes,setNotes]=useState(''); const [points,setPoints]=useState<Point[]>(newPoints); const [point,setPoint]=useState(0);
 const [survey,setSurvey]=useState<FieldSurvey|null>(null); const [analysis,setAnalysis]=useState<AssessmentAnalysis|null>(null); const [busy,setBusy]=useState(false); const [exporting,setExporting]=useState(false); const locked=useRef(false); const picking=useRef(false);
 const visitDraftId=useRef<string|undefined>(undefined);
 const requestRef=useRef<AbortController|null>(null);
 const [expandedGuidance,setExpandedGuidance]=useState<number|null>(0);
 const photoLimit=mode==='detailed'?3:1;
 const photoRule=mode==='detailed'?'detailedPhotoRule':'quickPhotoRule';
 useEffect(()=>()=>{requestRef.current?.abort();requestRef.current=null;locked.current=false},[]);

 function cancelAnalysis(){
   requestRef.current?.abort();
   requestRef.current=null;
   locked.current=false;
   setBusy(false);
 }
 function chooseMode(next:Mode){
   if(next===mode)return;
   setMode(next);
   setPoints(newPoints());
   setPoint(0);
   setSurvey(null);
   setAnalysis(null);
 }

 const pulse=useRef(new Animated.Value(0)).current; const [reduce,setReduce]=useState(true);
 useEffect(()=>{let live=true; AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(live)setReduce(v)}).catch(()=>{}); const sub=AccessibilityInfo.addEventListener('reduceMotionChanged',setReduce); return()=>{live=false;sub.remove()}},[]);
 useEffect(()=>{if(!busy||reduce)return; pulse.setValue(0); const a=Animated.loop(Animated.sequence([Animated.timing(pulse,{toValue:1,duration:1400,easing:Easing.inOut(Easing.ease),useNativeDriver:true,isInteraction:false}),Animated.timing(pulse,{toValue:0,duration:1400,useNativeDriver:true,isInteraction:false})]));a.start();return()=>a.stop()},[busy,reduce,pulse]);
 const selected=points[point]; const totalPhotos=points.reduce((a,p)=>a+p.photos.length,0); const currentSurvey=survey ?? {mode,name:fieldName,location,fieldPin:fieldLocation.pin,areaHa:area.trim()?Number(area):null,stage,notes,points,language};
 const totalObserved=currentSurvey.points.reduce((a,p)=>a+Number(p.observed||0),0); const symptomatic=currentSurvey.points.reduce((a,p)=>a+Number(p.symptomatic||0),0); const incidence=analysis?.observedIncidence ?? (totalObserved>0?symptomatic/totalObserved*100:0);
 const resultRows=useMemo(()=>{if(!survey||!analysis)return []; const m=new Map<string|null,number>(); const byKey=new Map(analysis.predictions.map(p=>[`${p.pointId}:${p.photoIndex}`,p])); for(const p of survey.points)for(let i=0;i<p.photos.length;i++){const label=byKey.get(`${p.id}:${i}`)?.disease?.trim()||null;m.set(label,(m.get(label)||0)+1)}return [...m].map(([label,count])=>({label,count})).sort((a,b)=>b.count-a.count)},[survey,analysis]);
 const resultCount=survey?.points.reduce((a,p)=>a+p.photos.length,0)||0;
 const recommendationList=analysis?.recommendations?.length?analysis.recommendations:[t('generic')];
 const guidanceGroups=analysis?.guidanceGroups??[];
 const recommendationHtml=guidanceGroups.length
   ? guidanceGroups.map(group=>{
       const lines=group.status==='available'
         ? [group.description,...group.symptoms,group.cause,...group.immediate,...group.management,...group.prevention,group.expert,group.disclaimer]
         : [group.message,group.expert,group.disclaimer];
       return '<h3>'+clean(group.name)+'</h3><ul>'+Array.from(new Set(lines.filter(Boolean))).map(line=>'<li>'+clean(line)+'</li>').join('')+'</ul>';
     }).join('')
   : '<ul>'+recommendationList.map(line=>'<li>'+clean(line)+'</li>').join('')+'</ul>';
 const displayDisease=(label:string|null)=>label?(analysis?.diseaseNames?.[label]||label):t('unknown');
 const meanSeverity=analysis?.meanSeverity ?? null;
 const validSeverityCount=analysis?.validSeverityCount ?? 0;
 const classificationCount=analysis?.classificationCount ?? analysis?.predictions.filter(p=>p.disease!==null).length ?? 0;

 function updatePoint(id:number, patch:Partial<Point>){setPoints(old=>old.map(p=>p.id===id?{...p,...patch}:p))}
 function back(){if(busy||exporting)return;if(step>0)setStep(step-1);else if(onClose)onClose();else if(router.canGoBack())router.back();else router.replace('/')}
 function reset(){setStep(0);setMode('quick');setName('');setEditName(false);setFieldLocation(EMPTY_FIELD_LOCATION);setArea('');setNotes('');setStage('tillering');setPoints(newPoints());setPoint(0);setSurvey(null);setAnalysis(null);clearVisitAssessment(visitDraftId.current);visitDraftId.current=undefined}
 async function pick(camera:boolean){if(picking.current||selected.photos.length>=photoLimit)return; if(camera&&Platform.OS==='web'){Alert.alert(t('camera'),t('webCamera'));return} picking.current=true; const id=selected.id;try{if(Platform.OS!=='web'){const permission=camera?await ImagePicker.requestCameraPermissionsAsync():await ImagePicker.requestMediaLibraryPermissionsAsync();if(!permission.granted){Alert.alert(t('title'),t('permission'));return}} const response=camera?await ImagePicker.launchCameraAsync({quality:.85}):await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsMultipleSelection:true,selectionLimit:photoLimit-selected.photos.length,quality:.85});if(!response.canceled){const uris=response.assets.map(a=>a.uri);setPoints(old=>old.map(p=>p.id===id?{...p,photos:[...p.photos,...Array.from(new Set(uris)).filter(u=>!old.some(x=>x.photos.includes(u)))].slice(0,photoLimit)}:p))}}catch{Alert.alert(t('title'),t('failed'))}finally{picking.current=false}}
 async function analyze(){
   if(locked.current||picking.current)return;
   if(points.some(p=>p.photos.length!==photoLimit)){
     Alert.alert(t('samples'),t(photoRule));
     return;
   }
   if(mode==='detailed'&&points.some(p=>!countsValid(p))){
     Alert.alert(t('samples'),t('countsRule'));
     return;
   }
   const data:FieldSurvey={mode,name:fieldName,location:location.trim(),fieldPin:fieldLocation.pin,areaHa:area.trim()?Number(area):null,stage,notes,points:points.map(p=>({...p,photos:[...p.photos]})),language};
   setSurvey(data);setAnalysis(null);setExpandedGuidance(0);clearVisitAssessment(visitDraftId.current);visitDraftId.current=undefined;
   const controller=new AbortController();
   requestRef.current=controller;
   locked.current=true;
   setBusy(true);
   try {
     // GPS and personal information are not sent to the image analysis service.
     const input={...data,fieldPin:null};
     const result=onAnalyzeSamples
       ? await onAnalyzeSamples(input)
       : await analyzeFieldSamples(input,controller.signal);
     if(controller.signal.aborted||requestRef.current!==controller)return;
     if(!result||!Array.isArray(result.predictions)||!Array.isArray(result.recommendations))throw new FieldAssessmentError('invalid');
     setAnalysis(result);setStep(3);
   } catch(error){
     if(controller.signal.aborted||requestRef.current!==controller)return;
     const code=error instanceof FieldAssessmentError?error.code:'server';
     const key:Key=code==='size'?'uploadSize':code==='format'?'uploadFormat':code==='validation'?'uploadValidation':code==='network'?'networkError':code==='timeout'?'timeoutError':code==='config'?'configError':'failed';
     Alert.alert(t('title'),t(key));
   } finally {
     if(requestRef.current===controller){
       requestRef.current=null;locked.current=false;setBusy(false);
     }
   }
 }
 async function exportPdf(){if(!survey||exporting)return;if(status!=='signedIn'){router.push('/login');return;}if(Platform.OS==='web'){Alert.alert(t('export'),t('webExport'));return}setExporting(true);try{const heading=clean(t('summary'));const rows=resultRows.map(r=>`<li>${clean(displayDisease(r.label))}: ${r.count}/${resultCount}</li>`).join('');const severityRows=analysis?.predictions.filter(p=>p.severity!==null&&Number.isFinite(p.severity)&&p.severity>=0&&p.severity<=100&&survey.points.some(s=>s.id===p.pointId&&p.photoIndex>=0&&p.photoIndex<s.photos.length)).map(p=>`<li>${clean(t('point'))} ${p.pointId}, ${clean(t('photo'))} ${p.photoIndex+1}: ${p.severity!.toFixed(1)}%</li>`).join('')||'';const html=`<html lang="${language}"><head><meta charset="UTF-8"><style>body{font:15px Arial,sans-serif;color:#153A26;padding:30px}h1,h2{color:#176B42}p,li{line-height:1.6}</style></head><body><h1>Govi Saviya AI</h1><h2>${heading}</h2><p>${clean(survey.name)} — ${clean(survey.location)}</p><p>${clean(t(survey.mode))} · ${survey.points.length} ${clean(t('point'))} · ${resultCount} ${clean(t('photo'))}</p><p>${clean(t('stage'))}: ${clean(t(survey.stage))}</p>${survey.areaHa!==null?`<p>${clean(t('area'))}: ${survey.areaHa} ha</p>`:''}${survey.mode==='detailed'?`<p>${clean(t('incidence'))}: ${symptomatic}/${totalObserved} (${incidence.toFixed(1)}%)</p><p>${clean(t('incidenceNote'))}</p>`:''}${analysis?`<h2>${clean(t('distribution'))}</h2><ul>${rows}</ul><p>${clean(t('ratioNote'))}</p><h2>${clean(t('severity'))}</h2><ul>${severityRows||`<li>${clean(t('unknown'))}</li>`}</ul><p>${clean(t('mean'))}: ${meanSeverity!==null?meanSeverity.toFixed(1)+'%':clean(t('unknown'))} (${validSeverityCount}/${resultCount})</p><p>${clean(t('severityWarning'))}</p>`:`<p>${clean(t('offline'))}</p>`}<h2>${clean(t('guidance'))}</h2>${analysis?.guidanceUnavailable?`<p>${clean(t('guidanceUnavailable'))}</p>`:''}${recommendationHtml}<p>${clean(survey.notes)}</p></body></html>`;const file=await Print.printToFileAsync({html});if(await Sharing.isAvailableAsync())await Sharing.shareAsync(file.uri,{mimeType:'application/pdf',dialogTitle:t('export')});else Alert.alert(t('export'),file.uri)}catch{Alert.alert(t('export'),t('failed'))}finally{setExporting(false)}}
 function renderGuidanceGroup(group:FieldGuidanceGroup,index:number){
   const open=expandedGuidance===index;
   const prediction=analysis?.predictions.find(p=>p.disease===group.inputDisease);
   const thumbnail=prediction
     ? survey?.points.find(p=>p.id===prediction.pointId)?.photos[prediction.photoIndex]
     : undefined;
   const sections: {key:Key;icon:Icon;lines:string[]}[] = group.status==='available'
     ? [
         {key:'overview',icon:'information-circle-outline',lines:[group.description]},
         {key:'symptomsTitle',icon:'search-outline',lines:group.symptoms},
         {key:'causeTitle',icon:'flask-outline',lines:[group.cause]},
         {key:'immediateTitle',icon:'clipboard-outline',lines:group.immediate},
         {key:'managementTitle',icon:'leaf-outline',lines:group.management},
         {key:'preventionTitle',icon:'shield-checkmark-outline',lines:group.prevention},
         {key:'expertTitle',icon:'headset-outline',lines:[group.expert]},
       ]
     : [
         {key:'overview',icon:'information-circle-outline',lines:[group.message||t('guidanceEmpty')]},
         {key:'expertTitle',icon:'headset-outline',lines:[group.expert]},
       ];
   return (
     <View key={group.id} style={s.guidanceGroup}>
       <Pressable accessibilityRole="button" accessibilityState={{expanded:open}}
         onPress={()=>setExpandedGuidance(open?null:index)} style={s.guidanceHeader}>
         {thumbnail ? (
           <Image source={{uri:thumbnail}} style={s.guidancePhoto}
             accessible accessibilityLabel={t('photoSample')}/>
         ) : (
           <View style={s.guidancePhotoPlaceholder}>
             <Ionicons name="leaf-outline" size={26} color={C.primary}/>
           </View>
         )}
         <View style={{flex:1,gap:5}}>
           <Text style={s.guidanceName}>{group.name}</Text>
           <Text style={s.small}>{t('predictedPhotos')}: {group.count}/{resultCount}</Text>
         </View>
         <Ionicons name={open?'chevron-up':'chevron-down'} color={C.primary} size={20}/>
       </Pressable>
       {open&&(
         <View style={s.guidanceBody}>
           {sections.filter(section=>section.lines.some(Boolean)).map(section=>(
             <View key={section.key} style={s.guidanceSection}>
               <View style={s.row}>
                 <Ionicons name={section.icon} size={20} color={C.primary}/>
                 <Text style={[s.label,{flex:1}]}>{t(section.key)}</Text>
               </View>
               {Array.from(new Set(section.lines.filter(Boolean))).map((line,i)=>(
                 <View style={s.guidanceBullet} key={i}>
                   <View style={s.guidanceDot}/>
                   <Text style={[s.small,{flex:1}]}>{line}</Text>
                 </View>
               ))}
             </View>
           ))}
           {group.disclaimer?<View style={s.guidanceDisclaimer}>
             <Ionicons name="information-circle-outline" size={19} color={C.warning}/>
             <Text style={[s.small,{flex:1}]}>{group.disclaimer}</Text>
           </View>:null}
         </View>
       )}
     </View>
   );
 }
 function btn(label:string,icon:Icon,action:()=>void,secondary=false,disabled=false){return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={action} style={({pressed})=>[secondary?s.secondary:s.primary,pressed&&{opacity:.78},disabled&&{opacity:.5}]}><Ionicons name={icon} size={20} color={secondary?C.primary:'#fff'}/><Text style={[s.buttonText,{color:secondary?C.primary:'#fff'}]}>{label}</Text></Pressable>}
 function title(label:string,icon:Icon){return <View style={s.row}><View style={s.iconBox}><Ionicons name={icon} size={21} color={C.primary}/></View><Text style={s.heading}>{label}</Text></View>}
 function input(label:string,value:string,set:(v:string)=>void,placeholder='',numeric=false){return <View style={{gap:6}}><Text style={s.label}>{label}</Text><TextInput value={value} onChangeText={set} placeholder={placeholder} placeholderTextColor={C.textSecondary} keyboardType={numeric?'decimal-pad':'default'} style={s.input}/></View>}
 function chip(label:string,active:boolean,action:()=>void){return <Pressable key={label} onPress={action} accessibilityRole="button" accessibilityState={{selected:active}} style={[s.chip,active&&s.activeChip]}><Text style={[s.small,{color:active?C.primary:C.text}]}>{label}</Text></Pressable>}
 const steps=[t('choose'),t('field'),t('samples'),t('summary')];
 return <SafeAreaView style={s.screen} edges={['top','bottom']}><StatusBar style={dark?'light':'dark'}/><View style={s.header}><Pressable onPress={back} accessibilityLabel={t('back')} disabled={busy||exporting} style={s.iconBox}><Ionicons name="arrow-back" size={23} color={C.primary}/></Pressable><View style={{flex:1}}><Text style={s.headerTitle}>{t('title')}</Text><Text style={s.small}>{steps[step]}</Text></View><Ionicons name="leaf" size={25} color={C.primary}/></View><View style={s.steps}>{steps.map((label,i)=><View key={i} style={{flex:1,alignItems:'center',gap:5}}><View style={[s.stepDot,i<=step&&{backgroundColor:'#176B42'}]}>{i<step?<Ionicons name="checkmark" size={15} color="#fff"/>:<Text style={{color:i===step?'#fff':C.textSecondary,fontWeight:'700'}}>{i+1}</Text>}</View><Text style={[s.small,{textAlign:'center',fontSize:10}]}>{label}</Text></View>)}</View>
 <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><ScrollView key={`${step}-${busy}`} keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
 {busy?<View style={s.card}><View style={s.scanPhoto}><Image source={{uri:points[0].photos[0]}} style={s.fill}/>{!reduce&&<Animated.View pointerEvents="none" style={[s.beam,{transform:[{translateY:pulse.interpolate({inputRange:[0,1],outputRange:[0,186]})}]}]}/>}</View><ActivityIndicator color={C.primary} size="large"/><Text style={[s.heading,{textAlign:'center'}]}>{t('processing')}</Text><Text style={[s.small,{textAlign:'center'}]}>{t('processingHelp')}</Text>{btn(t('cancel'),'close-circle-outline',cancelAnalysis,true)}</View>:null}
 {!busy&&step===0&&<><View style={s.banner}><Image source={FIELD_IMAGE} style={s.fill}/><View style={s.bannerShade}><Text style={s.bannerTitle}>{t('title')}</Text></View></View>{(['quick','detailed'] as const).map(m=><Pressable key={m} onPress={()=>chooseMode(m)} accessibilityRole="button" accessibilityState={{selected:mode===m}} style={[s.card,mode===m&&{borderColor:C.primary,backgroundColor:C.primaryLight}]}>{title(t(m),m==='quick'?'flash-outline':'analytics-outline')}<Text style={s.small}>{t(m==='quick'?'quickHelp':'detailedHelp')}</Text><Ionicons name={mode===m?'checkmark-circle':'ellipse-outline'} size={22} color={C.primary}/></Pressable>)}{btn(t('next'),'arrow-forward',()=>setStep(1))}</>}
 {!busy&&step===1&&<><View style={s.card}>{title(t('field'),'location-outline')}<View style={s.stat}><Text style={s.small}>{t('autoLabel')}</Text><Text style={s.label}>{fieldName}</Text><Pressable onPress={()=>setEditName(v=>!v)} accessibilityRole="button"><Text style={[s.small,{color:C.primary,fontWeight:'700'}]}>{t('editName')}</Text></Pressable></View>{editName&&input(t('name'),name,setName,generatedName)}<FieldLocationSelector value={fieldLocation} onChange={setFieldLocation}/>{input(t('area'),area,setArea,'0.25',true)}<Text style={s.label}>{t('stage')}</Text><View style={s.chips}>{(['vegetative','tillering','flowering','maturity'] as const).map(v=>chip(t(v),stage===v,()=>setStage(v)))}</View>{input(t('notes'),notes,setNotes)}</View>{btn(t('next'),'arrow-forward',()=>{if(!location.trim()||(area.trim()&&(!Number.isFinite(Number(area))||Number(area)<=0))){Alert.alert(t('title'),t('invalid'));return}setStep(2)})}</>}
 {!busy&&step===2&&<><View style={s.card}>{title(t('samples'),'map-outline')}<Text style={s.small}>{t('sampleHelp')}</Text><View style={s.fieldMap}>{positions.map((p,i)=><Pressable key={i} onPress={()=>setPoint(i)} accessibilityLabel={`${t('point')} ${i+1}`} style={[s.mapDot,{left:`${p.x}%`,top:`${p.y}%`,backgroundColor:point===i?'#0A5B32':points[i].photos.length?'#539660':'#fff',borderColor:'#176B42'}]}><Text style={{fontWeight:'800',color:point===i||points[i].photos.length?'#fff':'#176B42'}}>{i+1}</Text></Pressable>)}</View><View style={s.chips}>{points.map((p,i)=>chip(`${i+1} · ${p.photos.length}/${photoLimit}`,point===i,()=>setPoint(i)))}</View><Text style={s.heading}>{t('point')} {selected.id}/5</Text><Text style={s.small}>{t(photoRule)}</Text><View style={s.photos}>{Array.from({length:photoLimit},(_,i)=><View key={i} style={s.photo}>{selected.photos[i]?<><Image source={{uri:selected.photos[i]}} style={s.fill}/><Pressable accessibilityLabel={t('remove')} style={s.remove} onPress={()=>updatePoint(selected.id,{photos:selected.photos.filter((_,j)=>j!==i)})}><Ionicons name="close" size={20} color="#fff"/></Pressable></>:<Pressable style={s.empty} onPress={()=>pick(false)} accessibilityLabel={t('gallery')}><Ionicons name="add" size={26} color={C.primary}/></Pressable>}</View>)}</View><View style={s.equalRow}><View style={{flex:1}}>{btn(t('camera'),'camera-outline',()=>pick(true),true,selected.photos.length>=photoLimit)}</View><View style={{flex:1}}>{btn(t('gallery'),'images-outline',()=>pick(false),true,selected.photos.length>=photoLimit)}</View></View>{mode==='detailed'&&<>{input(t('observed'),selected.observed,v=>updatePoint(selected.id,{observed:v}),'20',true)}{input(t('symptomatic'),selected.symptomatic,v=>updatePoint(selected.id,{symptomatic:v}),'0',true)}</>}</View><Text style={s.small}>{totalPhotos}/{5*photoLimit} {t('photo')} · {points.filter(p=>p.photos.length).length}/5 {t('point')}</Text>{point<4&&btn(`${t('point')} ${point+2}`,'arrow-forward',()=>setPoint(point+1),true)}{btn(t('analyze'),'scan-outline',analyze)}</>}
 {!busy&&step===3&&survey&&<><View style={s.card}>{title(t('summary'),'clipboard-outline')}<Text style={s.headerTitle}>{survey.name}</Text><Text style={s.small}>{survey.location} · {t(survey.mode)}</Text><View style={s.equalRow}><View style={s.stat}><Text style={s.number}>{survey.points.length}</Text><Text style={s.small}>{t('point')}</Text></View><View style={s.stat}><Text style={s.number}>{resultCount}</Text><Text style={s.small}>{t('photo')}</Text></View></View></View>{!analysis&&<View style={s.notice}><Ionicons name="information-circle" size={22} color={C.warning}/><Text style={[s.small,{flex:1}]}>{t('offline')}</Text></View>}{survey.mode==='detailed'&&<View style={s.card}>{title(t('incidence'),'analytics-outline')}<Text style={s.number}>{incidence.toFixed(1)}%</Text><Text style={s.label}>{symptomatic}/{totalObserved}</Text><View style={s.track}><View style={[s.bar,{width:`${incidence}%` as `${number}%`}]}/></View><Text style={s.small}>{t('incidenceNote')}</Text></View>}{analysis&&<><View style={s.notice}><Ionicons name="information-circle-outline" size={22} color={C.warning}/><Text style={[s.small,{flex:1}]}>{t('liveNote')}</Text></View><View style={s.card}>{title(t('distribution'),'pie-chart-outline')}<Text style={s.small}>{t('classified')}: {classificationCount}/{resultCount}</Text>{classificationCount<resultCount&&<Text style={s.small}>{t('partial')}</Text>}{resultRows.map((r,i)=><View key={i} style={{gap:5}}><View style={s.row}><Text style={[s.label,{flex:1}]}>{displayDisease(r.label)}</Text><Text style={s.label}>{r.count}/{resultCount}</Text></View><View style={s.track}><View style={[s.bar,{width:`${resultCount?r.count/resultCount*100:0}%` as `${number}%`}]}/></View></View>)}<Text style={s.small}>{t('ratioNote')}</Text></View><View style={s.card}>{title(t('severity'),'analytics-outline')}<View style={s.stat}><Text style={s.small}>{t('mean')}</Text><Text style={[s.number,{color:C.warning}]}>{meanSeverity!==null?meanSeverity.toFixed(1)+'%':t('unknown')}</Text>{meanSeverity!==null&&<View style={[s.track,{width:'100%'}]}><View style={[s.bar,{width:`${meanSeverity}%` as `${number}%`,backgroundColor:C.warning}]}/></View>}<Text style={s.small}>{t('usable')}: {validSeverityCount}/{resultCount}</Text></View>{(analysis.advisorySeverityCount??0)>0&&<View style={s.guidanceDisclaimer}><Ionicons name="warning-outline" size={22} color={C.warning}/><View style={{flex:1,gap:4}}><Text style={s.label}>{t('reviewNeeded')}</Text><Text style={s.small}>{t('advisory')}: {analysis.advisorySeverityCount}</Text></View></View>}{survey.points.flatMap(p=>p.photos.map((_,i)=>{const r=analysis.predictions.find(r=>r.pointId===p.id&&r.photoIndex===i);const value=r?.severity;const valid=typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=100;return <View key={`${p.id}-${i}`} style={s.row}><Text style={[s.small,{flex:1}]}>{t('point')} {p.id} · {i+1}</Text><Text style={s.label}>{valid?`${value.toFixed(1)}%`:t('unknown')}</Text></View>}))}<Text style={s.small}>{t('severityWarning')}</Text></View></>}<View style={s.card}>{title(t('guidance'),'book-outline')}{analysis?.guidanceUnavailable&&<Text style={s.small}>{t('guidanceUnavailable')}</Text>}{guidanceGroups.length?guidanceGroups.map(renderGuidanceGroup):recommendationList.map((r,i)=><View key={i} style={s.row}><Ionicons name="information-circle-outline" size={19} color={C.primary}/><Text style={[s.small,{flex:1}]}>{r}</Text></View>)}</View><View style={[s.card,{backgroundColor:C.primaryLight}]}>{title(t('visit'),'headset-outline')}<Text style={s.small}>{t('visitHelp')}</Text>{btn(t('remoteAction'),'chatbubbles-outline',()=>router.push('/volunteer-consultation'),true)}{btn(t('visitAction'),'calendar-outline',()=>{if(!survey)return;clearVisitAssessment(visitDraftId.current);const draftId=prepareVisitAssessment(survey,analysis,user?.id?String(user.id):null);visitDraftId.current=draftId;router.push({pathname:'/field-visit-booking',params:{draftId}})})}</View>{status==='signedIn'?btn(t('export'),'document-text-outline',exportPdf,true,exporting):<View style={s.card}><Text style={s.small}>{t('reportLoginHelp')}</Text>{btn(t('reportLogin'),'lock-closed-outline',()=>router.push('/login'),true,status==='loading')}</View>}{btn(t('reset'),'refresh-outline',reset,true,exporting)}</>}
 </ScrollView></KeyboardAvoidingView>
 </SafeAreaView>;
}

const styles=(C:ThemeColors)=>StyleSheet.create({
 guidanceGroup:{borderWidth:1,borderColor:C.border,borderRadius:16,backgroundColor:C.background,overflow:'hidden'},
 guidanceHeader:{flexDirection:'row',gap:12,alignItems:'center',padding:12,minHeight:77},
 guidancePhoto:{width:62,height:62,borderRadius:12,backgroundColor:C.primaryLight},
 guidancePhotoPlaceholder:{width:62,height:62,borderRadius:12,backgroundColor:C.primaryLight,alignItems:'center',justifyContent:'center'},
 guidanceName:{fontSize:16,lineHeight:23,fontWeight:'800',color:C.text},
 guidanceBody:{padding:13,borderTopWidth:1,borderTopColor:C.border,gap:16,backgroundColor:C.surface},
 guidanceSection:{gap:9},
 guidanceBullet:{flexDirection:'row',alignItems:'flex-start',gap:8,paddingLeft:2},
 guidanceDot:{width:6,height:6,borderRadius:3,backgroundColor:C.primary,marginTop:7},
 guidanceDisclaimer:{flexDirection:'row',alignItems:'flex-start',gap:9,padding:12,borderRadius:12,borderWidth:1,borderColor:C.border,backgroundColor:C.background},
 screen:{flex:1,backgroundColor:C.background},header:{flexDirection:'row',alignItems:'center',paddingHorizontal:14,paddingVertical:12,gap:10,borderBottomWidth:1,borderColor:C.border},headerTitle:{fontSize:21,fontWeight:'800',color:C.text},iconBox:{width:42,height:42,borderRadius:13,backgroundColor:C.primaryLight,alignItems:'center',justifyContent:'center'},steps:{flexDirection:'row',padding:12,gap:4},stepDot:{width:28,height:28,borderRadius:14,backgroundColor:C.surface,alignItems:'center',justifyContent:'center'},content:{paddingHorizontal:12,paddingBottom:24,gap:14},card:{backgroundColor:C.surface,borderWidth:1,borderColor:C.border,borderRadius:18,padding:15,gap:12},heading:{flex:1,color:C.text,fontSize:17,fontWeight:'800'},row:{flexDirection:'row',alignItems:'center',gap:9},small:{color:C.textSecondary,fontSize:13,lineHeight:19},label:{color:C.text,fontSize:14,fontWeight:'600'},primary:{backgroundColor:'#176B42',borderRadius:15,minHeight:50,padding:12,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},secondary:{backgroundColor:C.surface,borderColor:C.border,borderWidth:1,borderRadius:15,minHeight:50,padding:12,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},buttonText:{fontSize:14,fontWeight:'700',flexShrink:1,textAlign:'center'},banner:{height:145,borderRadius:18,overflow:'hidden',backgroundColor:'#164A26'},fill:{width:'100%',height:'100%'},bannerShade:{position:'absolute',left:0,right:0,bottom:0,padding:15,backgroundColor:'rgba(0,40,20,.65)'},bannerTitle:{fontSize:23,color:'#fff',fontWeight:'800'},input:{borderWidth:1,borderColor:C.border,borderRadius:12,backgroundColor:C.background,color:C.text,fontSize:15,paddingHorizontal:12,paddingVertical:12,minHeight:48},chips:{flexDirection:'row',flexWrap:'wrap',gap:8},chip:{paddingHorizontal:12,paddingVertical:10,borderRadius:12,borderWidth:1,borderColor:C.border,backgroundColor:C.background},activeChip:{borderColor:C.primary,backgroundColor:C.primaryLight},fieldMap:{height:160,position:'relative',overflow:'hidden',borderRadius:14,backgroundColor:C.primaryLight,borderWidth:1,borderColor:C.border},mapDot:{position:'absolute',width:32,height:32,marginLeft:-16,marginTop:-12,borderRadius:16,borderWidth:2,alignItems:'center',justifyContent:'center'},photos:{flexDirection:'row',gap:8},photo:{flex:1,aspectRatio:1,borderRadius:13,overflow:'hidden',backgroundColor:C.primaryLight},empty:{flex:1,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:C.border,borderStyle:'dashed',borderRadius:13},remove:{position:'absolute',top:5,right:5,width:28,height:28,borderRadius:14,backgroundColor:'rgba(0,0,0,.65)',alignItems:'center',justifyContent:'center'},equalRow:{flexDirection:'row',gap:9},stat:{flex:1,backgroundColor:C.primaryLight,borderRadius:14,padding:12,alignItems:'center'},number:{fontSize:29,fontWeight:'800',color:C.primary},track:{height:8,backgroundColor:C.border,borderRadius:5,overflow:'hidden'},bar:{height:'100%',backgroundColor:C.primary,borderRadius:5},notice:{flexDirection:'row',alignItems:'flex-start',gap:10,padding:13,backgroundColor:C.surface,borderRadius:14,borderWidth:1,borderColor:C.border},scanPhoto:{height:210,borderRadius:15,overflow:'hidden'},beam:{position:'absolute',top:8,left:8,right:8,height:3,backgroundColor:'#C9FFB7'}});