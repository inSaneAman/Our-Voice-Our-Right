/**
 * Glossary data with simple, 6th-grade level explanations
 */

export interface GlossaryTerm {
  id: string;
  term: string;
  termHi: string;
  definition: string;
  definitionHi: string;
  howItHelps: string;
  howItHelpsHi: string;
  icon: string;
  metricKey?: string; // Links to dashboard metric
}

export const glossaryTerms: GlossaryTerm[] = [
  {
    id: 'avg-days-work',
    term: 'Average Days of Work per Household',
    termHi: 'काम के दिन',
    definition: 'How many days of work each family got on average in one month.',
    definitionHi: 'एक महीने में हर परिवार को औसतन कितने दिन का काम मिला।',
    howItHelps: 'When this number is higher, it means more families are getting regular work. This helps you know if jobs are being shared fairly in your district.',
    howItHelpsHi: 'जब यह संख्या अधिक होती है, इसका मतलब है कि अधिक परिवारों को नियमित काम मिल रहा है। यह आपको बताता है कि आपके जिले में नौकरियां निष्पक्ष रूप से बांटी जा रही हैं या नहीं।',
    icon: '📅',
    metricKey: 'avg_days',
  },
  {
    id: 'wage-expenditure',
    term: 'Wage Expenditure',
    termHi: 'मजदूरी खर्च',
    definition: 'The total money paid to workers as wages for their work.',
    definitionHi: 'श्रमिकों को उनके काम के लिए मजदूरी के रूप में दी गई कुल राशि।',
    howItHelps: 'This shows how much money is actually reaching workers in your district. If this number grows, it means more people are getting paid, which helps families earn money and improve their lives.',
    howItHelpsHi: 'यह दिखाता है कि आपके जिले में श्रमिकों तक वास्तव में कितना पैसा पहुंच रहा है। अगर यह संख्या बढ़ती है, तो इसका मतलब है कि अधिक लोगों को पैसा मिल रहा है, जो परिवारों को कमाई करने और अपने जीवन में सुधार करने में मदद करता है।',
    icon: '💰',
    metricKey: 'wage_expenditure',
  },
  {
    id: 'persondays',
    term: 'Persondays Generated',
    termHi: 'कुल काम',
    definition: 'The total number of work days created for all workers together.',
    definitionHi: 'सभी श्रमिकों के लिए मिलाकर बनाए गए काम के दिनों की कुल संख्या।',
    howItHelps: 'A higher number means more work opportunities were created. This tells you if the work program is running well and creating enough jobs for people who need them.',
    howItHelpsHi: 'अधिक संख्या का मतलब है कि अधिक रोजगार के अवसर बनाए गए। यह आपको बताता है कि काम का कार्यक्रम अच्छे से चल रहा है और जरूरतमंद लोगों के लिए पर्याप्त नौकरियां बना रहा है या नहीं।',
    icon: '👥',
    metricKey: 'persondays',
  },
  {
    id: 'households-provided',
    term: 'Households Provided Work',
    termHi: 'रोज़गार मिला',
    definition: 'How many families got work under this program.',
    definitionHi: 'इस कार्यक्रम के तहत कितने परिवारों को काम मिला।',
    howItHelps: 'This number shows how many families in your area are benefiting from the work program. If it is growing, it means the program is helping more families earn money.',
    howItHelpsHi: 'यह संख्या दिखाती है कि आपके इलाके में कितने परिवार काम के कार्यक्रम से लाभान्वित हो रहे हैं। अगर यह बढ़ रही है, तो इसका मतलब है कि कार्यक्रम अधिक परिवारों को पैसा कमाने में मदद कर रहा है।',
    icon: '🏠',
    metricKey: 'households',
  },
  {
    id: 'households-demanded',
    term: 'Households Demanded Work',
    termHi: 'काम मांगने वाले परिवार',
    definition: 'How many families asked for work but may not have received it.',
    definitionHi: 'कितने परिवारों ने काम मांगा लेकिन उन्हें काम नहीं मिला हो।',
    howItHelps: 'If this number is much higher than the number of families who got work, it means many people want jobs but are not getting them. This helps you see if there is a need for more work opportunities.',
    howItHelpsHi: 'अगर यह संख्या उन परिवारों की संख्या से बहुत अधिक है जिन्हें काम मिला, तो इसका मतलब है कि बहुत से लोग नौकरी चाहते हैं लेकिन उन्हें नहीं मिल रही। यह आपको दिखाता है कि क्या अधिक रोजगार के अवसरों की जरूरत है।',
    icon: '📋',
  },
  {
    id: 'total-expenditure',
    term: 'Total Expenditure',
    termHi: 'कुल व्यय',
    definition: 'All the money spent on the work program in your district.',
    definitionHi: 'आपके जिले में काम के कार्यक्रम पर खर्च की गई सभी पैसे।',
    howItHelps: 'This shows if enough money is being spent in your district. It helps you understand if the government is investing enough to create jobs and help families in your area.',
    howItHelpsHi: 'यह दिखाता है कि आपके जिले में पर्याप्त पैसा खर्च हो रहा है या नहीं। यह आपको समझने में मदद करता है कि सरकार नौकरियां बनाने और आपके इलाके के परिवारों की मदद के लिए पर्याप्त निवेश कर रही है या नहीं।',
    icon: '💵',
  },
];

/**
 * Get glossary term by metric key
 */
export function getGlossaryTermByMetricKey(metricKey: string): GlossaryTerm | undefined {
  return glossaryTerms.find(term => term.metricKey === metricKey);
}

/**
 * Get glossary term by ID
 */
export function getGlossaryTermById(id: string): GlossaryTerm | undefined {
  return glossaryTerms.find(term => term.id === id);
}

