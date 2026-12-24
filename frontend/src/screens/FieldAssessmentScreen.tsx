
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import * as FileSystem from "expo-file-system/legacy";
import { Ionicons } from "@expo/vector-icons";

type Language = "en" | "si" | "ta";
type Step = 0 | 1 | 2;

type Field = {
  id: string;
  name: string;
  location: string;
  latitude: string;
  longitude: string;
};

type AssessmentPayload = {
  field: Field;
  crop: string;
  cropStage: string;
  plantCount: string;
  affectedPlants: string;
  assessedArea: string;
  affectedPercentage: number;
  affectedAreaValue: number;
  notes: string;
  photos: string[];
};

type AssessmentResult = {
  issue: string;
  scientificName?: string;
  confidence: number;
  affectedPercent: number;
  affectedAreaValue: number;
  severity: string;
  recommendations: string[];
};

type Props = {
  language?: Language;
  onClose?: () => void;
  onSubmitAssessment?: (
    payload: AssessmentPayload
  ) => Promise<AssessmentResult>;
};

const C = {
  primary: "#176B42",
  background: "#F5F8F2",
  surface: "#FFFFFF",
  text: "#1C3026",
  muted: "#68796E",
  border: "#DCE6DC",
  paleGreen: "#E8F2E7",
  lightGreen: "#F0F6EC",
  yellow: "#F2C94C",
  danger: "#C75B4A",
};

const COPY = {
  en: {
    title: "Field Assessment",
    subtitle: "Assess crop health in your field",
    selectField: "Select Field",
    selectOption: "Select an option",
    fieldAName: "Field A – Medawachchiya",
    fieldBName: "Field B – Medawachchiya",
    fieldCName: "Field C – Medawachchiya",
    photos: "Photos",
    details: "Details",
    result: "Result",
    addPhotos: "Add Leaf Photos (3–6)",
    photoHelp: "Upload clear photos of affected leaves from different angles.",
    addPhoto: "Add Photos",
    camera: "Camera",
    gallery: "Gallery",
    photoCount: "photos added",
    nextDetails: "Next: Field Details",
    fieldDetails: "Field Details",
    crop: "Crop",
    cropStage: "Crop Stage",
    plantCount: "Estimated Plant Count",
    affectedPlants: "Affected Plants",
    assessedArea: "Assessed Area (ha)",
    notes: "Notes (optional)",
    notesPlaceholder: "Describe visible symptoms...",
    analyze: "Analyze with AI",
    analyzing: "Analyzing...",
    analysisResult: "Assessment Result (AI)",
    demo: "Demo result — connect your AI service for a real diagnosis.",
    likelyIssue: "Likely Issue",
    confidence: "Confidence",
    affectedArea: "Estimated Affected Area",
    affectedPercentage: "Affected Percentage",
    recommendations: "Recommendations",
    save: "Save Report",
    consultation: "Request Consultation",
    back: "Back",
    selectAtLeast3: "Please add at least 3 leaf photos.",
    maxPhotos: "You can add up to 6 photos.",
    permission: "Permission required",
    cameraPermission: "Please allow camera access.",
    galleryPermission: "Please allow photo library access.",
    rice: "Rice (Paddy)",
    maize: "Maize",
    tea: "Tea",
    vegetable: "Vegetables",
    tillering: "Tillering (20–40 days)",
    vegetative: "Vegetative",
    flowering: "Flowering",
    moderate: "Moderate",
    issue: "Rice Leaf Blast",
    advice1: "Remove heavily infected leaves.",
    advice2: "Ensure proper field drainage.",
    advice3: "Monitor the crop again in 5–7 days.",
    fieldA: "Field A – Medawachchiya",
    fieldB: "Field B – Medawachchiya",
    fieldC: "Field C – Medawachchiya",
    addMore: "Add More",
    noPhotos: "No photos selected yet",
  },

  si: {
    title: "කෙත්බිම් පරීක්ෂාව",
    subtitle: "ඔබගේ වගාවේ සෞඛ්‍ය තත්ත්වය පරීක්ෂා කරන්න",
    selectField: "කෙත්බිම තෝරන්න",
    selectOption: "විකල්පයක් තෝරන්න",
    fieldAName: "කෙත්බිම A – මැදවච්චිය",
    fieldBName: "කෙත්බිම B – මැදවච්චිය",
    fieldCName: "කෙත්බිම C – මැදවච්චිය",
    photos: "ඡායාරූප",
    details: "විස්තර",
    result: "ප්‍රතිඵල",
    addPhotos: "පත්‍ර ඡායාරූප එක් කරන්න (3–6)",
    photoHelp: "බලපෑමට ලක් වූ පත්‍ර විවිධ කෝණවලින් පැහැදිලිව ඡායාරූපගත කරන්න.",
    addPhoto: "ඡායාරූප එක් කරන්න",
    camera: "කැමරාව",
    gallery: "ගැලරිය",
    photoCount: "ඡායාරූප එක් කර ඇත",
    nextDetails: "ඊළඟ: කෙත්බිම් විස්තර",
    fieldDetails: "කෙත්බිම් විස්තර",
    crop: "බෝගය",
    cropStage: "වගා අවධිය",
    plantCount: "මුළු පැළ ගණන",
    affectedPlants: "රෝගී පැළ ගණන",
    assessedArea: "පරීක්ෂා කළ භූමි ප්‍රමාණය (ha)",
    notes: "සටහන් (අත්‍යවශ්‍ය නොවේ)",
    notesPlaceholder: "පෙනෙන රෝග ලක්ෂණ සඳහන් කරන්න...",
    analyze: "AI මඟින් විශ්ලේෂණය කරන්න",
    analyzing: "විශ්ලේෂණය කරමින්...",
    analysisResult: "පරීක්ෂණ ප්‍රතිඵල (AI)",
    demo: "ආදර්ශ ප්‍රතිඵලයකි — සැබෑ රෝග විනිශ්චය සඳහා AI සේවාව සම්බන්ධ කරන්න.",
    likelyIssue: "විය හැකි ගැටලුව",
    confidence: "විශ්වාස මට්ටම",
    affectedArea: "බලපෑමට ලක් වූ භූමි ප්‍රමාණය",
    affectedPercentage: "බලපෑමට ලක් වූ ප්‍රතිශතය",
    recommendations: "නිර්දේශ",
    save: "වාර්තාව සුරකින්න",
    consultation: "උපදේශනයක් ඉල්ලන්න",
    back: "ආපසු",
    selectAtLeast3: "කරුණාකර පත්‍ර ඡායාරූප 3ක්වත් එක් කරන්න.",
    maxPhotos: "ඡායාරූප 6ක් දක්වා පමණක් එක් කළ හැක.",
    permission: "අවසර අවශ්‍යයි",
    cameraPermission: "කැමරා අවසරය ලබා දෙන්න.",
    galleryPermission: "ගැලරි අවසරය ලබා දෙන්න.",
    rice: "වී",
    maize: "ඉරිඟු",
    tea: "තේ",
    vegetable: "එළවළු",
    tillering: "පඳුරු දැමීම (දින 20–40)",
    vegetative: "වර්ධන අවධිය",
    flowering: "මල් පිපීම",
    moderate: "මධ්‍යස්ථ",
    issue: "වී පත්‍ර පිළිස්සුම් රෝගය",
    advice1: "දැඩි ලෙස රෝගී වූ පත්‍ර ඉවත් කරන්න.",
    advice2: "නිසි ජලවහනය තහවුරු කරන්න.",
    advice3: "දින 5–7කින් නැවත පරීක්ෂා කරන්න.",
    fieldA: "කෙත්බිම A – මැදවච්චිය",
    fieldB: "කෙත්බිම B – මැදවච්චිය",
    fieldC: "කෙත්බිම C – මැදවච්චිය",
    addMore: "තවත් එක් කරන්න",
    noPhotos: "තවම ඡායාරූප තෝරා නැත",
  },

  ta: {
    title: "வயல் மதிப்பீடு",
    subtitle: "உங்கள் வயலின் பயிர் ஆரோக்கியத்தை மதிப்பிடுங்கள்",
    selectField: "வயலைத் தேர்ந்தெடுக்கவும்",
    selectOption: "ஒரு விருப்பத்தைத் தேர்ந்தெடுக்கவும்",
    fieldAName: "வயல் A – மெதவச்சியா",
    fieldBName: "வயல் B – மெதவச்சியா",
    fieldCName: "வயல் C – மெதவச்சியா",
    photos: "புகைப்படங்கள்",
    details: "விவரங்கள்",
    result: "முடிவு",
    addPhotos: "இலைப் புகைப்படங்களைச் சேர்க்கவும் (3–6)",
    photoHelp: "பாதிக்கப்பட்ட இலைகளை வெவ்வேறு கோணங்களில் பதிவேற்றவும்.",
    addPhoto: "புகைப்படங்களைச் சேர்க்கவும்",
    camera: "கேமரா",
    gallery: "புகைப்படத் தொகுப்பு",
    photoCount: "புகைப்படங்கள் சேர்க்கப்பட்டன",
    nextDetails: "அடுத்து: வயல் விவரங்கள்",
    fieldDetails: "வயல் விவரங்கள்",
    crop: "பயிர்",
    cropStage: "பயிர் நிலை",
    plantCount: "மொத்த செடிகள்",
    affectedPlants: "பாதிக்கப்பட்ட செடிகள்",
    assessedArea: "மதிப்பிடப்பட்ட பரப்பளவு (ha)",
    notes: "குறிப்புகள்",
    notesPlaceholder: "அறிகுறிகளை விவரிக்கவும்...",
    analyze: "AI மூலம் பகுப்பாய்வு செய்யவும்",
    analyzing: "பகுப்பாய்வு செய்கிறது...",
    analysisResult: "மதிப்பீட்டு முடிவு (AI)",
    demo: "மாதிரி முடிவு — உண்மையான நோயறிதலுக்கு AI சேவையை இணைக்கவும்.",
    likelyIssue: "சாத்தியமான பிரச்சினை",
    confidence: "நம்பகத்தன்மை",
    affectedArea: "பாதிக்கப்பட்ட பரப்பளவு",
    affectedPercentage: "பாதிக்கப்பட்ட சதவீதம்",
    recommendations: "பரிந்துரைகள்",
    save: "அறிக்கையைச் சேமிக்கவும்",
    consultation: "ஆலோசனை கோரவும்",
    back: "பின்",
    selectAtLeast3: "குறைந்தது 3 புகைப்படங்களைச் சேர்க்கவும்.",
    maxPhotos: "அதிகபட்சம் 6 புகைப்படங்கள்.",
    permission: "அனுமதி தேவை",
    cameraPermission: "கேமரா அனுமதியை வழங்கவும்.",
    galleryPermission: "புகைப்பட அனுமதியை வழங்கவும்.",
    rice: "நெல்",
    maize: "சோளம்",
    tea: "தேயிலை",
    vegetable: "காய்கறிகள்",
    tillering: "தூர் விடும் நிலை",
    vegetative: "வளர்ச்சி நிலை",
    flowering: "பூக்கும் நிலை",
    moderate: "மிதமான",
    issue: "நெல் இலைக் கருகல் நோய்",
    advice1: "பாதிக்கப்பட்ட இலைகளை அகற்றவும்.",
    advice2: "சரியான நீர் வடிகால் வசதியை உறுதி செய்யவும்.",
    advice3: "5–7 நாட்களில் மீண்டும் கண்காணிக்கவும்.",
    fieldA: "வயல் A – மெதவச்சியா",
    fieldB: "வயல் B – மெதவச்சியா",
    fieldC: "வயல் C – மெதவச்சியா",
    addMore: "மேலும் சேர்க்கவும்",
    noPhotos: "புகைப்படங்கள் தேர்ந்தெடுக்கப்படவில்லை",
  },
} as const;

const FIELDS: Field[] = [
  {
    id: "A",
    name: "Field A",
    location: "Medawachchiya",
    latitude: "8.5742",
    longitude: "80.5019",
  },
  {
    id: "B",
    name: "Field B",
    location: "Medawachchiya",
    latitude: "8.5791",
    longitude: "80.5084",
  },
  {
    id: "C",
    name: "Field C",
    location: "Medawachchiya",
    latitude: "8.5688",
    longitude: "80.4962",
  },
];

const LOCATION_SUGGESTIONS = [
  "Medawachchiya",
  "Anuradhapura",
  "Mihintale",
  "Thambuttegama",
  "Nochchiyagama",
  "Kebithigollewa",
  "Vavuniya",
  "Polonnaruwa",
  "Kurunegala",
  "Dambulla",
  "Kandy",
  "Matale",
];

export default function FieldAssessmentScreen({
  language = "en",
  onClose,
  onSubmitAssessment,
}: Props) {
  const t = COPY[language];

  const [step, setStep] = useState<Step>(0);
  const [selectedField, setSelectedField] = useState(FIELDS[0]);
  const [locationQuery, setLocationQuery] = useState(FIELDS[0].location);
  const [photos, setPhotos] = useState<string[]>([]);
  const [crop, setCrop] = useState<"rice" | "maize" | "tea" | "vegetable">("rice");
  const [cropStage, setCropStage] = useState<"tillering" | "vegetative" | "flowering">("tillering");
  const [plantCount, setPlantCount] = useState("2800");
  const [affectedPlants, setAffectedPlants] = useState("700");
  const [assessedArea, setAssessedArea] = useState("0.25");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [dropdown, setDropdown] = useState<"field" | "crop" | "stage" | null>(null);

  const fieldLabel = useMemo(() => {
    if (selectedField.id === "A") return t.fieldAName;
    if (selectedField.id === "B") return t.fieldBName;
    if (selectedField.id === "C") return t.fieldCName;
    return `${selectedField.name} – ${selectedField.location}`;
  }, [selectedField, t]);

  const totalValue = Number(plantCount.replace(/,/g, ""));
  const affectedValue = Number(affectedPlants.replace(/,/g, ""));
  const areaValue = Number(assessedArea);

  const validNumbers =
    Number.isFinite(totalValue) &&
    Number.isFinite(affectedValue) &&
    Number.isFinite(areaValue) &&
    totalValue > 0 &&
    affectedValue >= 0 &&
    affectedValue <= totalValue &&
    areaValue > 0;

  const livePercentage = validNumbers
    ? (affectedValue / totalValue) * 100
    : 0;

  const liveAffectedArea = validNumbers
    ? (areaValue * livePercentage) / 100
    : 0;

  const matchingLocations = LOCATION_SUGGESTIONS.filter((place) =>
    place.toLowerCase().includes(locationQuery.toLowerCase())
  ).slice(0, 5);

  const addFromGallery = async () => {
    if (photos.length >= 6) {
      Alert.alert(t.title, t.maxPhotos);
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(t.permission, t.galleryPermission);
      return;
    }

    const response = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: 6 - photos.length,
      quality: 0.85,
    });

    if (!response.canceled) {
      const selected = response.assets.map((asset) => asset.uri);
      setPhotos((current) => [...current, ...selected].slice(0, 6));
    }
  };

  const takePhoto = async () => {
    if (photos.length >= 6) {
      Alert.alert(t.title, t.maxPhotos);
      return;
    }

    const permission = await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(t.permission, t.cameraPermission);
      return;
    }

    const response = await ImagePicker.launchCameraAsync({
      quality: 0.85,
    });

    if (!response.canceled && response.assets[0]) {
      setPhotos((current) => [
        ...current,
        response.assets[0].uri,
      ].slice(0, 6));
    }
  };

  const choosePhotos = () => {
    Alert.alert(t.addPhoto, "", [
      { text: t.camera, onPress: takePhoto },
      { text: t.gallery, onPress: addFromGallery },
      { text: t.back, style: "cancel" },
    ]);
  };

  const analyze = async () => {
    if (photos.length < 3) {
      Alert.alert(t.title, t.selectAtLeast3);
      return;
    }

    if (
      !locationQuery.trim() ||
      !plantCount.trim() ||
      !affectedPlants.trim() ||
      !assessedArea.trim() ||
      !validNumbers
    ) {
      Alert.alert(
        t.title,
        "Please enter valid details. Affected plants cannot exceed total plants."
      );
      return;
    }

    setLoading(true);

    const percentage = Number(livePercentage.toFixed(2));
    const affectedArea = Number(liveAffectedArea.toFixed(4));

    const payload: AssessmentPayload = {
      field: selectedField,
      crop: t[crop],
      cropStage: t[cropStage],
      plantCount,
      affectedPlants,
      assessedArea,
      affectedPercentage: percentage,
      affectedAreaValue: affectedArea,
      notes,
      photos,
    };

    try {
      if (onSubmitAssessment) {
        const response = await onSubmitAssessment(payload);
        setResult({
          ...response,
          affectedPercent: percentage,
          affectedAreaValue: affectedArea,
        });
      } else {
        await new Promise((resolve) => setTimeout(resolve, 900));

        setResult({
          issue: t.issue,
          scientificName: "Pyricularia oryzae",
          confidence: 92,
          affectedPercent: percentage,
          affectedAreaValue: affectedArea,
          severity:
            percentage >= 50
              ? "High"
              : percentage >= 20
              ? t.moderate
              : "Low",
          recommendations: [
            t.advice1,
            t.advice2,
            t.advice3,
          ],
        });
      }

      setStep(2);
    } catch (error) {
      Alert.alert(t.title, "Unable to analyze. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const removePhoto = (uri: string) => {
    setPhotos((current) => current.filter((item) => item !== uri));
  };

  const saveReportAsPdf = async () => {
    if (!result) return;

    try {
      const escapeHtml = (value: string) =>
        value.replace(/[&<>"']/g, (char) => ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }[char] || char));

      const firstPhotoUri = photos[0];
      let photoHtml = "";

      if (firstPhotoUri) {
        const base64Photo = await FileSystem.readAsStringAsync(
          firstPhotoUri,
          { encoding: FileSystem.EncodingType.Base64 }
        );

        const extension = firstPhotoUri.split("?")[0].split(".").pop()?.toLowerCase();
        const mimeType = extension === "png" ? "image/png" : "image/jpeg";

        photoHtml = `<img src="data:${mimeType};base64,${base64Photo}" style="width:100%;max-height:300px;object-fit:contain;margin:15px auto;" />`;
      }

      const recommendationsHtml = result.recommendations
        .map((item) => `<li>${escapeHtml(item)}</li>`)
        .join("");

      const html = `
        <html>
        <head>
          <meta charset="utf-8"/>
          <style>
            body { font-family: Arial; padding: 30px; color: #1C3026; }
            h1 { color: #176B42; text-align:center; }
            h2 { color: #176B42; }
            .card { background:#F0F6EC; padding:18px; border-radius:12px; line-height:2; }
          </style>
        </head>
        <body>
          <h1>GOVI SAVIYA AI</h1>
          <p style="text-align:center">FIELD ASSESSMENT REPORT</p>
          ${photoHtml}
          <h2>Assessment Details</h2>
          <div class="card">
            <p><b>Field:</b> ${escapeHtml(fieldLabel)}</p>
            <p><b>Total Plants:</b> ${escapeHtml(plantCount)}</p>
            <p><b>Affected Plants:</b> ${escapeHtml(affectedPlants)}</p>
            <p><b>Assessed Area:</b> ${areaValue} ha</p>
            <p><b>Affected Percentage:</b> ${result.affectedPercent}%</p>
            <p><b>Affected Area:</b> ${result.affectedAreaValue} ha</p>
            <p><b>Disease:</b> ${escapeHtml(result.issue)}</p>
            <p><b>Scientific Name:</b> ${escapeHtml(result.scientificName || "N/A")}</p>
            <p><b>Confidence:</b> ${result.confidence}%</p>
            <p><b>Severity:</b> ${escapeHtml(result.severity)}</p>
          </div>
          <h2>Recommendations</h2>
          <ul>${recommendationsHtml}</ul>
          <p><b>Notes:</b> ${escapeHtml(notes || "None")}</p>
          <p style="text-align:center;color:#68796E;font-size:11px;margin-top:30px">
            ${!onSubmitAssessment ? "Demo assessment result." : "Generated by GOVI SAVIYA AI."}
          </p>
        </body>
        </html>
      `;

      const file = await Print.printToFileAsync({ html });
      const canShare = await Sharing.isAvailableAsync();

      if (canShare) {
        await Sharing.shareAsync(file.uri, {
          mimeType: "application/pdf",
          dialogTitle: "Save Assessment Result PDF",
        });
      } else {
        Alert.alert(t.title, `PDF created at: ${file.uri}`);
      }
    } catch (error) {
      Alert.alert(t.title, "Could not create the PDF report.");
    }
  };


  const stepNames = [t.photos, t.details, t.result];

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          onPress={() =>
            step === 0 ? onClose?.() : setStep((step - 1) as Step)
          }
          style={styles.headerBack}
        >
          <Ionicons name={step === 0 ? "close" : "arrow-back"} size={23} color={C.surface} />
        </Pressable>

        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>
            {step === 0 ? "Field Assessment" : step === 1 ? t.fieldDetails : t.analysisResult}
          </Text>
          <Text style={styles.headerSubtitle}>{t.subtitle}</Text>
        </View>
        <View style={styles.helpIcon}>
          <Ionicons name="help" size={20} color={C.primary} />
        </View>
      </View>

      <View style={styles.stepper}>
        {stepNames.map((name, index) => {
          const active = index === step;
          const complete = index < step;

          return (
            <React.Fragment key={name}>
              <View style={styles.stepItem}>
                <View style={[
                  styles.stepCircle,
                  !active && !complete && styles.stepCircleInactive,
                  complete && styles.stepCircleComplete,
                ]}>
                  <Text style={styles.stepNumber}>
  {index + 1}
</Text>

                </View>
                <View style={[
                  styles.stepLabelBox,
                  active && styles.stepLabelBoxActive,
                  complete && styles.stepLabelBoxComplete,
                ]}>
                  <Text style={[
                    styles.stepLabel,
                    active && styles.stepLabelActive,
                    complete && styles.stepLabelComplete,
                  ]}>
                    {name}
                  </Text>
                </View>
              </View>
              {index < 2 && <View style={styles.stepLine} />}
            </React.Fragment>
          );
        })}
      </View>

      <Modal
        visible={dropdown !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setDropdown(null)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setDropdown(null)}>
          <Pressable style={styles.dropdownModal} onPress={() => {}}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>
              {dropdown === "field" ? t.selectField : dropdown === "crop" ? t.crop : t.cropStage}
            </Text>

            {(dropdown === "field"
              ? FIELDS.map((f) => ({
                  value: f.id,
                  label: f.id === "A" ? t.fieldAName : f.id === "B" ? t.fieldBName : t.fieldCName,
                }))
              : dropdown === "crop"
              ? (["rice", "maize", "tea", "vegetable"] as const).map((v) => ({ value: v, label: t[v] }))
              : (["tillering", "vegetative", "flowering"] as const).map((v) => ({ value: v, label: t[v] }))
            ).map((option) => {
              const selected =
                dropdown === "field" ? selectedField.id === option.value :
                dropdown === "crop" ? crop === option.value :
                cropStage === option.value;

              return (
                <Pressable
                  key={option.value}
                  style={[styles.dropdownOption, selected && styles.dropdownOptionSelected]}
                  onPress={() => {
                    if (dropdown === "field") {
                      const field = FIELDS.find((f) => f.id === option.value);
                      if (field) {
                        setSelectedField(field);
                        setLocationQuery(field.location);
                      }
                    } else if (dropdown === "crop") {
                      setCrop(option.value as typeof crop);
                    } else {
                      setCropStage(option.value as typeof cropStage);
                    }
                    setDropdown(null);
                  }}
                >
                  <Text style={[styles.dropdownOptionText, selected && styles.dropdownOptionTextSelected]}>
                    {option.label}
                  </Text>
                  {selected && <Ionicons name="checkmark-circle" size={19} color={C.primary} />}
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {step === 0 && (
          <>
            <Text style={styles.sectionTitle}>{t.addPhotos}</Text>
            <Text style={styles.helper}>{t.photoHelp}</Text>

            <View style={styles.photoGrid}>
              {photos.map((uri, index) => (
                <View key={`${uri}-${index}`} style={styles.photoWrap}>
                  <Image source={{ uri }} style={styles.photo} />
                  <Pressable style={styles.removePhoto} onPress={() => removePhoto(uri)}>
                    <Ionicons name="close" size={14} color={C.surface} />
                  </Pressable>
                </View>
              ))}

              {photos.length < 6 && (
                <Pressable style={styles.addPhotoTile} onPress={choosePhotos}>
                  <Ionicons name="camera" size={26} color={C.primary} />
                  <Text style={styles.addPhotoText}>{t.addPhoto}</Text>
                </Pressable>
              )}
            </View>

            <Text style={styles.photoCount}>
              {photos.length}/6 {t.photoCount}
            </Text>

            <Pressable style={styles.secondaryButton} onPress={choosePhotos}>
              <Ionicons name="camera-outline" size={18} color={C.primary} />
              <Text style={styles.secondaryButtonText}>{t.addMore}</Text>
            </Pressable>

            <PrimaryButton
              title={t.nextDetails}
              onPress={() => {
                if (photos.length < 3) Alert.alert(t.title, t.selectAtLeast3);
                else setStep(1);
              }}
            />
          </>
        )}

        {step === 1 && (
          <>
            <Text style={styles.sectionTitle}>{t.fieldDetails}</Text>

            <FormLabel>{t.selectField}</FormLabel>

            <View style={styles.locationSearchWrap}>
              <Ionicons name="search" size={18} color={C.muted} />
              <TextInput
                value={locationQuery}
                onChangeText={(value) => {
                  setLocationQuery(value);
                  if (value !== selectedField.location) {
                    setSelectedField({
                      id: "custom",
                      name: "Selected Field",
                      location: "",
                      latitude: "",
                      longitude: "",
                    });
                  }
                }}
                placeholder="Type a town or field location..."
                placeholderTextColor={C.muted}
                style={styles.locationSearchInput}
              />
              {!!locationQuery && (
                <Pressable onPress={() => {
                  setLocationQuery("");
                  setSelectedField({
                    id: "custom",
                    name: "Selected Field",
                    location: "",
                    latitude: "",
                    longitude: "",
                  });
                }}>
                  <Ionicons name="close-circle" size={18} color={C.muted} />
                </Pressable>
              )}
            </View>

            {locationQuery.trim().length > 0 && locationQuery !== selectedField.location && (
              <View style={styles.locationSuggestions}>
                {matchingLocations.map((place) => (
                  <Pressable
                    key={place}
                    style={styles.locationSuggestion}
                    onPress={() => {
                      setLocationQuery(place);
                      setSelectedField({
                        id: "custom",
                        name: "Selected Field",
                        location: place,
                        latitude: "",
                        longitude: "",
                      });
                    }}
                  >
                    <Ionicons name="location-outline" size={18} color={C.primary} />
                    <Text style={styles.locationSuggestionText}>{place}</Text>
                    <Ionicons name="chevron-forward" size={15} color={C.muted} />
                  </Pressable>
                ))}
                {matchingLocations.length === 0 && (
                  <Text style={styles.locationNoResults}>No matching saved locations.</Text>
                )}
              </View>
            )}

            <Text style={styles.dropdownHint}>
              {selectedField.latitude
                ? `${selectedField.latitude}° N, ${selectedField.longitude}° E`
                : "Choose a suggested location"}
            </Text>

            <FormLabel>{t.crop}</FormLabel>
            <Dropdown value={t[crop]} placeholder={t.selectOption} onPress={() => setDropdown("crop")} />

            <FormLabel>{t.cropStage}</FormLabel>
            <Dropdown value={t[cropStage]} placeholder={t.selectOption} onPress={() => setDropdown("stage")} />

            <FormLabel>{t.plantCount} *</FormLabel>
            <TextInput
              value={plantCount}
              onChangeText={setPlantCount}
              style={styles.input}
              placeholder="e.g. 2800"
              keyboardType="numeric"
              placeholderTextColor={C.muted}
            />

            <FormLabel>{t.affectedPlants} *</FormLabel>
            <TextInput
              value={affectedPlants}
              onChangeText={setAffectedPlants}
              style={styles.input}
              placeholder="e.g. 700"
              keyboardType="numeric"
              placeholderTextColor={C.muted}
            />

            <FormLabel>{t.assessedArea} *</FormLabel>
            <TextInput
              value={assessedArea}
              onChangeText={setAssessedArea}
              style={styles.input}
              placeholder="e.g. 0.25"
              keyboardType="decimal-pad"
              placeholderTextColor={C.muted}
            />

            <View style={styles.calculationCard}>
              <Text style={styles.calculationTitle}>Live Assessment Calculation</Text>
              <View style={styles.calculationRow}>
                <Text style={styles.calculationLabel}>{t.affectedPercentage}</Text>
                <Text style={styles.calculationValue}>
                  {validNumbers ? `${livePercentage.toFixed(1)}%` : "--"}
                </Text>
              </View>
              <View style={styles.calculationRow}>
                <Text style={styles.calculationLabel}>{t.affectedArea}</Text>
                <Text style={styles.calculationValue}>
                  {validNumbers ? `${liveAffectedArea.toFixed(4)} ha` : "--"}
                </Text>
              </View>
              {!validNumbers && (
                <Text style={styles.validationText}>
                  Enter valid values. Affected plants must not exceed total plants.
                </Text>
              )}
            </View>

            <FormLabel>{t.notes}</FormLabel>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              style={[styles.input, styles.notesInput]}
              placeholder={t.notesPlaceholder}
              placeholderTextColor={C.muted}
              multiline
              textAlignVertical="top"
            />

            <View style={styles.photoMiniRow}>
              <Ionicons name="images-outline" size={18} color={C.primary} />
              <Text style={styles.photoMiniText}>{photos.length}/6 {t.photoCount}</Text>
            </View>

            <PrimaryButton
              title={loading ? t.analyzing : t.analyze}
              onPress={analyze}
              disabled={loading || !validNumbers || !locationQuery.trim() || !plantCount.trim() || !affectedPlants.trim() || !assessedArea.trim()}
            />

            {loading && <ActivityIndicator color={C.primary} style={{ marginTop: 14 }} />}
          </>
        )}

        {step === 2 && result && (
          <>
            <View style={styles.resultHero}>
              <View style={styles.resultAvatar}>
                <Ionicons name="sparkles" size={22} color="#8A6810" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.resultHeroTitle}>{t.analysisResult}</Text>
                <Text style={styles.resultHeroSub}>{fieldLabel}</Text>
              </View>
              <View style={styles.aiPill}>
                <Text style={styles.aiPillText}>AI</Text>
              </View>
            </View>

            {!onSubmitAssessment && (
              <View style={styles.demoNotice}>
                <Ionicons name="information-circle-outline" size={17} color="#806315" />
                <Text style={styles.demoText}>{t.demo}</Text>
              </View>
            )}

            <View style={styles.issueCard}>
              {photos[0] && <Image source={{ uri: photos[0] }} style={styles.resultImage} />}
              <View style={{ flex: 1 }}>
                <Text style={styles.mutedLabel}>{t.likelyIssue}</Text>
                <Text style={styles.issueTitle}>{result.issue}</Text>
                {!!result.scientificName && (
                  <Text style={styles.scientific}>{result.scientificName}</Text>
                )}
                <View style={styles.confidencePill}>
                  <Text style={styles.confidenceText}>{t.confidence}: {result.confidence}%</Text>
                </View>
              </View>
            </View>

            <View style={styles.impactCard}>
              <Text style={styles.cardTitle}>{t.affectedPercentage}</Text>
              <View style={styles.impactContent}>
                <View style={styles.donut}>
                  <Text style={styles.donutValue}>{result.affectedPercent.toFixed(1)}%</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.impactPercent}>{result.affectedPercent.toFixed(1)}%</Text>
                  <Text style={styles.impactDescription}>{result.severity}</Text>
                </View>
              </View>
            </View>

            <View style={styles.impactCard}>
              <Text style={styles.cardTitle}>{t.affectedArea}</Text>
              <Text style={styles.impactPercent}>{result.affectedAreaValue.toFixed(4)} ha</Text>
              <Text style={styles.impactDescription}>
                {result.affectedAreaValue.toFixed(2)} hectares of the assessed area
              </Text>
            </View>

            <View style={styles.recommendCard}>
              <Text style={styles.cardTitle}>{t.recommendations}</Text>
              {result.recommendations.map((item, index) => (
                <View key={`${index}-${item}`} style={styles.recommendRow}>
                  <Ionicons name="checkmark-circle" size={17} color={C.primary} />
                  <Text style={styles.recommendText}>{item}</Text>
                </View>
              ))}
            </View>

            <Pressable style={styles.secondaryButton} onPress={saveReportAsPdf}>
              <Ionicons name="download-outline" size={18} color={C.primary} />
              <Text style={styles.secondaryButtonText}>{t.save}</Text>
            </Pressable>

            <PrimaryButton
              title={t.consultation}
              onPress={() => Alert.alert(t.consultation, "Connect this action to your consultation workflow.")}
            />
          </>
        )}
      </ScrollView>
    </View>
  );
}

function Dropdown({
  value,
  placeholder,
  onPress,
}: {
  value: string;
  placeholder: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.dropdownButton}>
      <Text style={styles.dropdownValue}>{value || placeholder}</Text>
      <Ionicons name="chevron-down" size={19} color={C.primary} />
    </Pressable>
  );
}

function PrimaryButton({
  title,
  onPress,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.primaryButton, disabled && { opacity: 0.6 }]}
    >
      {disabled ? (
        <ActivityIndicator color={C.surface} />
      ) : (
        <Text style={styles.primaryButtonText}>{title}</Text>
      )}
      {!disabled && <Ionicons name="arrow-forward" size={18} color={C.surface} />}
    </Pressable>
  );
}

function FormLabel({ children }: { children: React.ReactNode }) {
  return <Text style={styles.formLabel}>{children}</Text>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.background },
  header: {
    backgroundColor: C.primary,
    paddingTop: 48,
    paddingBottom: 17,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
  },

  headerBack: { width: 36, height: 36, justifyContent: "center" },
  headerText: { flex: 1, marginLeft: 8 },
  headerTitle: { color: C.surface, fontSize: 24, fontWeight: "700" },
  headerSubtitle: { color: "#DCEBDD", fontSize: 12, marginTop: 3 },
  helpIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
  },
  

  stepper: {
    backgroundColor: C.surface,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  stepItem: { alignItems: "center", flex: 0 },
  stepCircle: {
  width: 32,
  height: 32,
  borderRadius: 16,
  borderWidth: 1.5,
  borderColor: C.primary,
  alignItems: "center",
  justifyContent: "center",
  backgroundColor: C.primary,
},

stepNumber: {
  color: C.surface,
  fontSize: 14,
  fontWeight: "700",
  textAlign: "center",
},
  stepCircleInactive: { backgroundColor: C.surface, borderColor: C.border },
  stepCircleComplete: { backgroundColor: C.primary },
  stepLine: { height: 2, flex: 1, backgroundColor: C.primary, marginHorizontal: 3, marginBottom: 23 },
  stepLabelBox: {
    minHeight: 34, minWidth: 76, paddingHorizontal: 9,
    paddingVertical: 7, borderRadius: 10, marginTop: 6,
    alignItems: "center", justifyContent: "center",
    backgroundColor: "#F1F4F0",
  },
  stepLabelBoxActive: { backgroundColor: C.primary },
  stepLabelBoxComplete: { backgroundColor: C.paleGreen },
  stepLabel: { fontSize: 12, color: C.muted, fontWeight: "600", textAlign: "center" },
  stepLabelActive: { color: C.surface, fontWeight: "700" },
  stepLabelComplete: { color: C.primary, fontWeight: "700" },

  content: { padding: 16, paddingBottom: 38 },
  sectionTitle: { fontSize: 18, fontWeight: "600", color: C.text, marginTop: 5 },
  helper: { color: C.muted, fontSize: 16, lineHeight: 23, marginTop: 5, marginBottom: 13 },

  dropdownHint: { color: C.muted, fontSize: 12, marginTop: 6 },
  locationSearchWrap: {
    minHeight: 50, borderRadius: 14, borderWidth: 1,
    borderColor: C.border, backgroundColor: C.surface,
    paddingHorizontal: 13, flexDirection: "row",
    alignItems: "center", gap: 9,
  },
  locationSearchInput: { flex: 1, minHeight: 48, color: C.text, fontSize: 15 },
  locationSuggestions: {
    backgroundColor: C.surface, borderRadius: 13,
    borderWidth: 1, borderColor: C.border, marginTop: 6,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  locationSuggestion: {
    minHeight: 44, flexDirection: "row",
    alignItems: "center", gap: 10,
    borderBottomWidth: 1, borderBottomColor: C.border,
  },
  locationSuggestionText: { flex: 1, color: C.text, fontSize: 14 },
  locationNoResults: { color: C.muted, fontSize: 12, padding: 10, lineHeight: 18 },

  dropdownButton: {
    minHeight: 50, borderRadius: 14, borderWidth: 1,
    borderColor: C.border, backgroundColor: C.surface,
    paddingHorizontal: 14, flexDirection: "row",
    alignItems: "center", justifyContent: "space-between",
  },
  dropdownValue: { color: C.text, fontSize: 13, flex: 1 },
  modalOverlay: {
    flex: 1, backgroundColor: "rgba(12, 31, 20, 0.42)",
    justifyContent: "center", padding: 22,
  },
  dropdownModal: {
    backgroundColor: C.surface, borderRadius: 22,
    padding: 18, shadowColor: "#000",
    shadowOpacity: 0.16, shadowRadius: 18, elevation: 8,
  },
  modalHandle: {
    width: 38, height: 4, borderRadius: 3,
    backgroundColor: "#D7E1D8", alignSelf: "center", marginBottom: 15,
  },
  modalTitle: { color: C.text, fontSize: 17, marginBottom: 12 },
  dropdownOption: {
    minHeight: 48, borderRadius: 12, paddingHorizontal: 12,
    flexDirection: "row", alignItems: "center",
    justifyContent: "space-between", marginTop: 6,
  },
  dropdownOptionSelected: { backgroundColor: C.paleGreen },
  dropdownOptionText: { color: C.text, fontSize: 13, flex: 1 },
  dropdownOptionTextSelected: { color: C.primary },

  photoGrid: { flexDirection: "row", flexWrap: "wrap", gap: 9, marginTop: 5 },
  photoWrap: { width: "31.5%", aspectRatio: 1, position: "relative" },
  photo: { width: "100%", height: "100%", borderRadius: 11 },
  removePhoto: {
    position: "absolute", right: 5, top: 5,
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: "#26352C", alignItems: "center", justifyContent: "center",
  },
  addPhotoTile: {
    width: "31.5%", aspectRatio: 1, borderRadius: 11,
    borderWidth: 1.5, borderStyle: "dashed",
    borderColor: "#9BB5A0", backgroundColor: C.lightGreen,
    alignItems: "center", justifyContent: "center", padding: 7,
  },
  addPhotoText: { color: C.primary, fontSize: 10, fontWeight: "700", marginTop: 6, textAlign: "center" },
  photoCount: { color: C.muted, fontSize: 11, textAlign: "center", marginTop: 8 },
  secondaryButton: {
    height: 43, borderRadius: 11, borderWidth: 1,
    borderColor: "#9BB5A0", backgroundColor: C.surface,
    flexDirection: "row", alignItems: "center",
    justifyContent: "center", gap: 8, marginTop: 12, marginBottom: 12,
  },
  secondaryButtonText: { color: C.primary, fontSize: 12, fontWeight: "800" },

  primaryButton: {
    minHeight: 48, borderRadius: 12, backgroundColor: C.primary,
    flexDirection: "row", alignItems: "center",
    justifyContent: "center", gap: 10, paddingHorizontal: 16, marginTop: 12,
  },
  primaryButtonText: { color: C.surface, fontSize: 16, fontWeight: "600" },

  formLabel: { color: C.text, fontSize: 15, fontWeight: "600", marginTop: 16, marginBottom: 8 },
  input: {
    minHeight: 45, borderRadius: 10, borderWidth: 1,
    borderColor: C.border, backgroundColor: C.surface,
    paddingHorizontal: 12, color: C.text, fontSize: 13,
  },
  notesInput: { minHeight: 88, paddingTop: 12 },
  photoMiniRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 17 },
  photoMiniText: { color: C.muted, fontSize: 11 },

  calculationCard: {
    backgroundColor: C.lightGreen, borderWidth: 1,
    borderColor: C.border, borderRadius: 13,
    padding: 14, marginTop: 14,
  },
  calculationTitle: { color: C.primary, fontSize: 14, fontWeight: "800", marginBottom: 10 },
  calculationRow: {
    flexDirection: "row", alignItems: "center",
    justifyContent: "space-between", paddingVertical: 7,
  },
  calculationLabel: { color: C.text, fontSize: 12, flex: 1 },
  calculationValue: { color: C.primary, fontSize: 16, fontWeight: "900" },
  validationText: { color: C.danger, fontSize: 11, marginTop: 8 },

  resultHero: {
    backgroundColor: C.surface, borderRadius: 14, padding: 13,
    flexDirection: "row", alignItems: "center", gap: 10,
    borderWidth: 1, borderColor: C.border,
  },
  resultAvatar: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: "#FFF4CC", alignItems: "center", justifyContent: "center",
  },
  resultHeroTitle: { color: C.text, fontSize: 16, fontWeight: "600" },
  resultHeroSub: { color: C.muted, fontSize: 10, marginTop: 3 },
  aiPill: { backgroundColor: C.primary, borderRadius: 7, paddingHorizontal: 9, paddingVertical: 5 },
  aiPillText: { color: C.surface, fontSize: 10, fontWeight: "900" },
  demoNotice: {
    flexDirection: "row", gap: 7, backgroundColor: "#FFF7DC",
    padding: 10, borderRadius: 9, marginTop: 10, alignItems: "center",
  },
  demoText: { flex: 1, color: "#806315", fontSize: 10, lineHeight: 15 },
  issueCard: {
    backgroundColor: C.surface, borderRadius: 14, padding: 12,
    flexDirection: "row", gap: 12, marginTop: 12,
    borderWidth: 1, borderColor: C.border,
  },
  resultImage: { width: 91, height: 100, borderRadius: 10 },
  mutedLabel: { color: C.muted, fontSize: 10 },
  issueTitle: { color: C.text, fontSize: 14, fontWeight: "900", marginTop: 4 },
  scientific: { color: C.muted, fontSize: 10, fontStyle: "italic", marginTop: 3 },
  confidencePill: {
    alignSelf: "flex-start", backgroundColor: "#FFF4CC",
    borderRadius: 7, paddingHorizontal: 8, paddingVertical: 5, marginTop: 8,
  },
  confidenceText: { color: "#806315", fontSize: 10, fontWeight: "800" },
  impactCard: {
    backgroundColor: C.surface, borderRadius: 14, padding: 14,
    marginTop: 12, borderWidth: 1, borderColor: C.border,
  },
  cardTitle: { color: C.text, fontSize: 13, fontWeight: "900", marginBottom: 12 },
  impactContent: { flexDirection: "row", alignItems: "center", gap: 18 },
  donut: {
    width: 83, height: 83, borderRadius: 42,
    borderWidth: 9, borderColor: "#E8D98A",
    alignItems: "center", justifyContent: "center",
    backgroundColor: "#FFFDF3",
  },
  donutValue: { color: C.primary, fontSize: 17, fontWeight: "900" },
  impactPercent: { color: C.text, fontSize: 17, fontWeight: "900" },
  impactDescription: { color: C.muted, fontSize: 11, marginTop: 4 },
  recommendCard: {
    backgroundColor: "#EAF4E5", borderRadius: 14,
    padding: 14, marginTop: 12, borderWidth: 1, borderColor: "#D6E8CE",
  },
  recommendRow: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginTop: 8 },
  recommendText: { flex: 1, color: C.text, fontSize: 11, lineHeight: 16 },
});
