import type { LanguageCode } from '../types/models';

export interface TranslationSet {
  appName: string;
  tagline: string;
  supportingMessage: string;
  tabs: {
    today: string;
    planner: string;
    roadmap: string;
    areas: string;
    progress: string;
  };
  greetings: {
    morning: string;
    afternoon: string;
    evening: string;
  };
  energy: {
    title: string;
    low: string;
    normal: string;
    high: string;
    extendedCheckIn: string;
  };
  sections: {
    currentPhase: string;
    topPriorities: string;
    wellnessGlance: string;
    familyOverview: string;
    weeklyProgress: string;
    lifeCoach: string;
  };
  actions: {
    quickAdd: string;
    save: string;
    cancel: string;
    edit: string;
    delete: string;
    undo: string;
    skip: string;
    viewRoadmap: string;
    addNote: string;
    setReminder: string;
    exportPdf: string;
    signInGoogle: string;
    signOut: string;
  };
}

const DICTIONARY: Record<LanguageCode, TranslationSet> = {
  en: {
    appName: 'Life Reset 2027',
    tagline: 'Rebuild. Restore. Rise.',
    supportingMessage: 'Health. Mind. Family. Growth. Independence.',
    tabs: {
      today: 'Today',
      planner: 'Planner',
      roadmap: 'Roadmap',
      areas: 'Life Areas',
      progress: 'Progress',
    },
    greetings: {
      morning: 'Good morning',
      afternoon: 'Good afternoon',
      evening: 'Good evening',
    },
    energy: {
      title: 'Daily energy check-in',
      low: 'Low energy',
      normal: 'Normal energy',
      high: 'High energy',
      extendedCheckIn: 'Extended check-in',
    },
    sections: {
      currentPhase: 'Current transformation phase',
      topPriorities: "Today's top three priorities",
      wellnessGlance: 'My wellness at a glance',
      familyOverview: "Today's family overview",
      weeklyProgress: 'Weekly progress',
      lifeCoach: 'My Life Coach',
    },
    actions: {
      quickAdd: 'Quick Add',
      save: 'Save',
      cancel: 'Cancel',
      edit: 'Edit',
      delete: 'Delete',
      undo: 'Undo',
      skip: 'Skip',
      viewRoadmap: 'View roadmap',
      addNote: 'Add note',
      setReminder: 'Set reminder',
      exportPdf: 'Export PDF',
      signInGoogle: 'Continue with Google',
      signOut: 'Sign out',
    },
  },
  hi: {
    appName: 'Life Reset 2027',
    tagline: 'पुनर्निर्माण. विश्राम. प्रगति.',
    supportingMessage: 'स्वास्थ्य. मन. परिवार. विकास. आत्मनिर्भरता.',
    tabs: {
      today: 'आज',
      planner: 'प्लानर',
      roadmap: 'रोडमैप',
      areas: 'जीवन क्षेत्र',
      progress: 'प्रगति',
    },
    greetings: {
      morning: 'सुप्रभात',
      afternoon: 'नमस्कार',
      evening: 'शुभ संध्या',
    },
    energy: {
      title: 'आज की ऊर्जा जाँच',
      low: 'कम ऊर्जा',
      normal: 'सामान्य ऊर्जा',
      high: 'अच्छी ऊर्जा',
      extendedCheckIn: 'विस्तृत जाँच',
    },
    sections: {
      currentPhase: 'वर्तमान परिवर्तन चरण',
      topPriorities: 'आज की शीर्ष तीन प्राथमिकताएँ',
      wellnessGlance: 'मेरा स्वास्थ्य एक नज़र में',
      familyOverview: 'आज का परिवार अवलोकन',
      weeklyProgress: 'साप्ताहिक प्रगति',
      lifeCoach: 'माई लाइफ कोच',
    },
    actions: {
      quickAdd: 'त्वरित जोड़ें',
      save: 'सहेजें',
      cancel: 'रद्द करें',
      edit: 'संपादित करें',
      delete: 'हटाएँ',
      undo: 'पूर्ववत करें',
      skip: 'छोड़ें',
      viewRoadmap: 'रोडमैप देखें',
      addNote: 'नोट जोड़ें',
      setReminder: 'रिमाइंडर सेट करें',
      exportPdf: 'PDF निर्यात',
      signInGoogle: 'Google से जारी रखें',
      signOut: 'साइन आउट',
    },
  },
  hinglish: {
    appName: 'Life Reset 2027',
    tagline: 'Rebuild. Restore. Rise.',
    supportingMessage: 'Health. Mind. Family. Growth. Independence.',
    tabs: {
      today: 'Aaj',
      planner: 'Planner',
      roadmap: 'Roadmap',
      areas: 'Life Areas',
      progress: 'Progress',
    },
    greetings: {
      morning: 'Good morning',
      afternoon: 'Good afternoon',
      evening: 'Good evening',
    },
    energy: {
      title: 'Aaj ka energy check-in',
      low: 'Low energy',
      normal: 'Normal energy',
      high: 'High energy',
      extendedCheckIn: 'Detailed check-in',
    },
    sections: {
      currentPhase: 'Current transformation phase',
      topPriorities: 'Aaj ki top 3 priorities',
      wellnessGlance: 'Meri wellness ek nazar mein',
      familyOverview: 'Aaj ka family overview',
      weeklyProgress: 'Weekly progress',
      lifeCoach: 'My Life Coach',
    },
    actions: {
      quickAdd: 'Quick Add',
      save: 'Save karein',
      cancel: 'Cancel',
      edit: 'Edit',
      delete: 'Delete',
      undo: 'Undo',
      skip: 'Skip',
      viewRoadmap: 'Roadmap dekhein',
      addNote: 'Note jodein',
      setReminder: 'Reminder lagayein',
      exportPdf: 'PDF Export',
      signInGoogle: 'Google se Sign-in karein',
      signOut: 'Sign out',
    },
  },
};

export function getTranslations(lang: LanguageCode = 'en'): TranslationSet {
  return DICTIONARY[lang] || DICTIONARY.en;
}
