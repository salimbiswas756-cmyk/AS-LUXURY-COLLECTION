import { BangladeshDivision } from './types';

export interface BdThanaInfo {
  name: string;
  bn: string;
}

export interface BdDistrictInfo {
  name: string;
  bn: string;
  division: BangladeshDivision;
  cx: number;
  cy: number;
  thanas: BdThanaInfo[];
}

export const DIVISION_BN_LABELS: Record<BangladeshDivision, string> = {
  Dhaka: 'ঢাকা',
  Chattogram: 'চট্টগ্রাম',
  Rajshahi: 'রাজশাহী',
  Khulna: 'খুলনা',
  Barishal: 'বরিশাল',
  Sylhet: 'সিলেট',
  Rangpur: 'রংপুর',
  Mymensingh: 'ময়মনসিংহ',
};

const t = (name: string, bn: string): BdThanaInfo => ({ name, bn });

export const BANGLADESH_DISTRICTS: BdDistrictInfo[] = [
  // ==================== DHAKA DIVISION (13) ====================
  {
    name: 'Dhaka',
    bn: 'ঢাকা',
    division: 'Dhaka',
    cx: 245,
    cy: 306,
    thanas: [
      t('Jatrabari', 'যাত্রাবাড়ী'),
      t('Mirpur', 'মিরপুর'),
      t('Uttara', 'উত্তরা'),
      t('Gulshan', 'গুলশান'),
      t('Banani', 'বনানী'),
      t('Dhanmondi', 'ধানমন্ডি'),
      t('Mohammadpur', 'মোহাম্মদপুর'),
      t('Motijheel', 'মতিঝিল'),
      t('Badda', 'বাড্ডা'),
      t('Khilgaon', 'খিলগাঁও'),
      t('Rampura', 'রামপুরা'),
      t('Tejgaon', 'তেজগাঁও'),
      t('Shahbagh', 'শাহবাগ'),
      t('Lalbagh', 'লালবাগ'),
      t('Wari', 'ওয়ারী'),
      t('Demra', 'ডেমরা'),
      t('Sabujbagh', 'সবুজবাগ'),
      t('Savar', 'সাভার'),
      t('Keraniganj', 'কেরানীগঞ্জ'),
      t('Dhamrai', 'ধামরাই'),
      t('Dohar', 'দোহার'),
      t('Nawabganj', 'নবাবগঞ্জ'),
    ],
  },
  {
    name: 'Gazipur',
    bn: 'গাজীপুর',
    division: 'Dhaka',
    cx: 248,
    cy: 274,
    thanas: [
      t('Gazipur Sadar', 'গাজীপুর সদর'),
      t('Tongi', 'টঙ্গী'),
      t('Kaliakair', 'কালিয়াকৈর'),
      t('Kaliganj', 'কালীগঞ্জ'),
      t('Kapasia', 'কাপাসিয়া'),
      t('Sreepur', 'শ্রীপুর'),
    ],
  },
  {
    name: 'Narayanganj',
    bn: 'নারায়ণগঞ্জ',
    division: 'Dhaka',
    cx: 266,
    cy: 318,
    thanas: [
      t('Narayanganj Sadar', 'নারায়ণগঞ্জ সদর'),
      t('Fatullah', 'ফতুল্লা'),
      t('Siddhirganj', 'সিদ্ধিরগঞ্জ'),
      t('Bandar', 'বন্দর'),
      t('Rupganj', 'রূপগঞ্জ'),
      t('Sonargaon', 'সোনারগাঁও'),
      t('Araihazar', 'আড়াইহাজার'),
    ],
  },
  {
    name: 'Tangail',
    bn: 'টাঙ্গাইল',
    division: 'Dhaka',
    cx: 212,
    cy: 254,
    thanas: [
      t('Tangail Sadar', 'টাঙ্গাইল সদর'),
      t('Mirzapur', 'মির্জাপুর'),
      t('Kalihati', 'কালিহাতী'),
      t('Sakhipur', 'সখিপুর'),
      t('Madhupur', 'মধুপুর'),
      t('Ghatail', 'ঘাটাইল'),
      t('Gopalpur', 'গোপালপুর'),
      t('Bhuapur', 'ভুয়াপুর'),
    ],
  },
  {
    name: 'Narsingdi',
    bn: 'নরসিংদী',
    division: 'Dhaka',
    cx: 278,
    cy: 288,
    thanas: [
      t('Narsingdi Sadar', 'নরসিংদী সদর'),
      t('Madhabdi', 'মাধবদী'),
      t('Palash', 'পলাশ'),
      t('Shibpur', 'শিবপুর'),
      t('Raipura', 'রায়পুরা'),
      t('Monohardi', 'মনোহরদী'),
      t('Belabo', 'বেলাব'),
    ],
  },
  {
    name: 'Munshiganj',
    bn: 'মুন্সীগঞ্জ',
    division: 'Dhaka',
    cx: 256,
    cy: 336,
    thanas: [
      t('Munshiganj Sadar', 'মুন্সীগঞ্জ সদর'),
      t('Sreenagar', 'শ্রীনগর'),
      t('Sirajdikhan', 'সিরাজদিখান'),
      t('Lohajang', 'লৌহজং'),
      t('Gazaria', 'গজারিয়া'),
      t('Tongibari', 'টঙ্গীবাড়ি'),
    ],
  },
  {
    name: 'Manikganj',
    bn: 'মানিকগঞ্জ',
    division: 'Dhaka',
    cx: 214,
    cy: 300,
    thanas: [
      t('Manikganj Sadar', 'মানিকগঞ্জ সদর'),
      t('Singair', 'সিংগাইর'),
      t('Saturia', 'সাটুরিয়া'),
      t('Ghior', 'ঘিওর'),
      t('Shibalaya', 'শিবালয়'),
      t('Harirampur', 'হরিরামপুর'),
      t('Daulatpur', 'দৌলতপুর'),
    ],
  },
  {
    name: 'Kishoreganj',
    bn: 'কিশোরগঞ্জ',
    division: 'Dhaka',
    cx: 288,
    cy: 250,
    thanas: [
      t('Kishoreganj Sadar', 'কিশোরগঞ্জ সদর'),
      t('Bhairab', 'ভৈরব'),
      t('Bajitpur', 'বাজিতপুর'),
      t('Katiadi', 'কটিয়াদী'),
      t('Pakundia', 'পাকুন্দিয়া'),
      t('Karimganj', 'করিমগঞ্জ'),
      t('Hossainpur', 'হোসেনপুর'),
    ],
  },
  {
    name: 'Faridpur',
    bn: 'ফরিদপুর',
    division: 'Dhaka',
    cx: 204,
    cy: 336,
    thanas: [
      t('Faridpur Sadar', 'ফরিদপুর সদর'),
      t('Bhanga', 'ভাঙ্গা'),
      t('Boalmari', 'বোয়ালমারী'),
      t('Nagarkanda', 'নগরকান্দা'),
      t('Sadarpur', 'সদরপুর'),
      t('Madhukhali', 'মধুখালী'),
    ],
  },
  {
    name: 'Rajbari',
    bn: 'রাজবাড়ী',
    division: 'Dhaka',
    cx: 184,
    cy: 316,
    thanas: [
      t('Rajbari Sadar', 'রাজবাড়ী সদর'),
      t('Pangsha', 'পাংশা'),
      t('Goalanda', 'গোয়ালন্দ'),
      t('Baliakandi', 'বালিয়াকান্দি'),
      t('Kalukhali', 'কালুখালী'),
    ],
  },
  {
    name: 'Gopalganj',
    bn: 'গোপালগঞ্জ',
    division: 'Dhaka',
    cx: 208,
    cy: 372,
    thanas: [
      t('Gopalganj Sadar', 'গোপালগঞ্জ সদর'),
      t('Tungipara', 'টুঙ্গিপাড়া'),
      t('Kotalipara', 'কোটালীপাড়া'),
      t('Kashiani', 'কাশিয়ানী'),
      t('Muksudpur', 'মুকসুদপুর'),
    ],
  },
  {
    name: 'Madaripur',
    bn: 'মাদারীপুর',
    division: 'Dhaka',
    cx: 234,
    cy: 368,
    thanas: [
      t('Madaripur Sadar', 'মাদারীপুর সদর'),
      t('Shibchar', 'শিবচর'),
      t('Kalkini', 'কালকিনি'),
      t('Rajoir', 'রাজৈর'),
      t('Dasar', 'ডাসার'),
    ],
  },
  {
    name: 'Shariatpur',
    bn: 'শরীয়তপুর',
    division: 'Dhaka',
    cx: 258,
    cy: 364,
    thanas: [
      t('Shariatpur Sadar', 'শরীয়তপুর সদর'),
      t('Janjira', 'জাজিরা'),
      t('Naria', 'নড়িয়া'),
      t('Bhedarganj', 'ভেদরগঞ্জ'),
      t('Damudya', 'ডামুড্যা'),
      t('Gosairhat', 'গোসাইরহাট'),
    ],
  },

  // ==================== CHATTOGRAM DIVISION (11) ====================
  {
    name: 'Chattogram',
    bn: 'চট্টগ্রাম',
    division: 'Chattogram',
    cx: 386,
    cy: 432,
    thanas: [
      t('Panchlaish', 'পাঁচলাইশ'),
      t('Khulshi', 'খুলশী'),
      t('Agrabad', 'আগ্রাবাদ'),
      t('Halishahar', 'হালিশহর'),
      t('Kotwali', 'কোতোয়ালী'),
      t('Nasirabad', 'নাসিরাবাদ'),
      t('Chawkbazar', 'চকবাজার'),
      t('Patenga', 'পতেঙ্গা'),
      t('Hathazari', 'হাটহাজারী'),
      t('Sitakunda', 'সীতাকুণ্ড'),
      t('Mirsharai', 'মীরসরাই'),
      t('Patiya', 'পটিয়া'),
      t('Anwara', 'আনোয়ারা'),
      t('Raozan', 'রাউজান'),
    ],
  },
  {
    name: 'Cox’s Bazar',
    bn: 'কক্সবাজার',
    division: 'Chattogram',
    cx: 418,
    cy: 545,
    thanas: [
      t('Cox’s Bazar Sadar', 'কক্সবাজার সদর'),
      t('Chakaria', 'চকরিয়া'),
      t('Ramu', 'রামু'),
      t('Ukhiya', 'উখিয়া'),
      t('Teknaf', 'টেকনাফ'),
      t('Moheshkhali', 'মহেশখালী'),
      t('Pekua', 'পেকুয়া'),
    ],
  },
  {
    name: 'Cumilla',
    bn: 'কুমিল্লা',
    division: 'Chattogram',
    cx: 320,
    cy: 344,
    thanas: [
      t('Cumilla Sadar', 'কুমিল্লা আদর্শ সদর'),
      t('Kandirpar', 'কান্দিরপাড়'),
      t('Daudkandi', 'দাউদকান্দি'),
      t('Chandina', 'চান্দিনা'),
      t('Debidwar', 'দেবিদ্বার'),
      t('Laksam', 'লাকসাম'),
      t('Chauddagram', 'চৌদ্দগ্রাম'),
      t('Muradnagar', 'মুরাদনগর'),
    ],
  },
  {
    name: 'Brahmanbaria',
    bn: 'ব্রাহ্মণবাড়িয়া',
    division: 'Chattogram',
    cx: 314,
    cy: 294,
    thanas: [
      t('Brahmanbaria Sadar', 'ব্রাহ্মণবাড়িয়া সদর'),
      t('Ashuganj', 'আশুগঞ্জ'),
      t('Kasba', 'কসবা'),
      t('Nabinagar', 'নবীনগর'),
      t('Sarail', 'সরাইল'),
      t('Bancharampur', 'বাঞ্ছারামপুর'),
    ],
  },
  {
    name: 'Chandpur',
    bn: 'চাঁদপুর',
    division: 'Chattogram',
    cx: 294,
    cy: 356,
    thanas: [
      t('Chandpur Sadar', 'চাঁদপুর সদর'),
      t('Hajiganj', 'হাজীগঞ্জ'),
      t('Matlab North', 'মতলব উত্তর'),
      t('Matlab South', 'মতলব দক্ষিণ'),
      t('Kachua', 'কচুয়া'),
      t('Faridganj', 'ফরিদগঞ্জ'),
    ],
  },
  {
    name: 'Feni',
    bn: 'ফেনী',
    division: 'Chattogram',
    cx: 344,
    cy: 378,
    thanas: [
      t('Feni Sadar', 'ফেনী সদর'),
      t('Chhagalnaiya', 'ছাগলনাইয়া'),
      t('Daganbhuiyan', 'দাগনভূঞা'),
      t('Parshuram', 'পরশুরাম'),
      t('Sonagazi', 'সোনাগাজী'),
      t('Fulgazi', 'ফুলগাজী'),
    ],
  },
  {
    name: 'Noakhali',
    bn: 'নোয়াখালী',
    division: 'Chattogram',
    cx: 322,
    cy: 392,
    thanas: [
      t('Noakhali Sadar', 'নোয়াখালী সদর'),
      t('Begumganj', 'বেগমগঞ্জ'),
      t('Companiganj', 'কোম্পানীগঞ্জ'),
      t('Chatkhil', 'চাটখিল'),
      t('Senbagh', 'সেনবাগ'),
      t('Hatiya', 'হাতিয়া'),
    ],
  },
  {
    name: 'Lakshmipur',
    bn: 'লক্ষ্মীপুর',
    division: 'Chattogram',
    cx: 298,
    cy: 382,
    thanas: [
      t('Lakshmipur Sadar', 'লক্ষ্মীপুর সদর'),
      t('Raipur', 'রায়পুর'),
      t('Ramganj', 'রামগঞ্জ'),
      t('Ramgati', 'রামগতি'),
      t('Kamalnagar', 'কমলনগর'),
    ],
  },
  {
    name: 'Khagrachhari',
    bn: 'খাগড়াছড়ি',
    division: 'Chattogram',
    cx: 388,
    cy: 382,
    thanas: [
      t('Khagrachhari Sadar', 'খাগড়াছড়ি সদর'),
      t('Dighinala', 'দীঘিনালা'),
      t('Ramgarh', 'রামগড়'),
      t('Matiranga', 'মাটিরাঙ্গা'),
      t('Panchhari', 'পানছড়ি'),
    ],
  },
  {
    name: 'Rangamati',
    bn: 'রাঙ্গামাটি',
    division: 'Chattogram',
    cx: 422,
    cy: 422,
    thanas: [
      t('Rangamati Sadar', 'রাঙ্গামাটি সদর'),
      t('Kaptai', 'কাপ্তাই'),
      t('Baghaichhari', 'বাঘাইছড়ি'),
      t('Rajasthali', 'রাজস্থলী'),
      t('Kawkhali', 'কাউখালী'),
    ],
  },
  {
    name: 'Bandarban',
    bn: 'বান্দরবান',
    division: 'Chattogram',
    cx: 432,
    cy: 486,
    thanas: [
      t('Bandarban Sadar', 'বান্দরবান সদর'),
      t('Lama', 'লামা'),
      t('Thanchi', 'থানচি'),
      t('Ruma', 'রুমা'),
      t('Alikadam', 'আলীকদম'),
    ],
  },

  // ==================== RAJSHAHI DIVISION (8) ====================
  {
    name: 'Rajshahi',
    bn: 'রাজশাহী',
    division: 'Rajshahi',
    cx: 108,
    cy: 222,
    thanas: [
      t('Boalia', 'বোয়ালিয়া'),
      t('Motihar', 'মতিহার'),
      t('Shaheb Bazar', 'সাহেব বাজার'),
      t('Rajpara', 'রাজপাড়া'),
      t('Shah Makhdum', 'শাহ মখদুম'),
      t('Paba', 'পবা'),
      t('Godagari', 'গোদাগাড়ী'),
      t('Bagha', 'বাঘা'),
    ],
  },
  {
    name: 'Bogura',
    bn: 'বগুড়া',
    division: 'Rajshahi',
    cx: 158,
    cy: 184,
    thanas: [
      t('Bogura Sadar', 'বগুড়া সদর'),
      t('Sherpur', 'শেরপুর'),
      t('Shibganj', 'শিবগঞ্জ'),
      t('Sonatala', 'সোনাতলা'),
      t('Adamdighi', 'আদমদীঘি'),
      t('Kahaloo', 'কাহালু'),
    ],
  },
  {
    name: 'Pabna',
    bn: 'পাবনা',
    division: 'Rajshahi',
    cx: 152,
    cy: 256,
    thanas: [
      t('Pabna Sadar', 'পাবনা সদর'),
      t('Ishwardi', 'ঈশ্বরদী'),
      t('Bera', 'বেড়া'),
      t('Santhia', 'সাঁথিয়া'),
      t('Chatmohar', 'চাটমোহর'),
      t('Sujanagar', 'সুজানগর'),
    ],
  },
  {
    name: 'Sirajganj',
    bn: 'সিরাজগঞ্জ',
    division: 'Rajshahi',
    cx: 184,
    cy: 226,
    thanas: [
      t('Sirajganj Sadar', 'সিরাজগঞ্জ সদর'),
      t('Ullahpara', 'উল্লাপাড়া'),
      t('Shahjadpur', 'শাহজাদপুর'),
      t('Belkuchi', 'বেলকুচি'),
      t('Kazipur', 'কাজিপুর'),
      t('Raiganj', 'রায়গঞ্জ'),
    ],
  },
  {
    name: 'Naogaon',
    bn: 'নওগাঁ',
    division: 'Rajshahi',
    cx: 126,
    cy: 182,
    thanas: [
      t('Naogaon Sadar', 'নওগাঁ সদর'),
      t('Mohadevpur', 'মহাদেবপুর'),
      t('Patnitala', 'পত্নীতলা'),
      t('Manda', 'মান্দা'),
      t('Atrai', 'আত্রাই'),
      t('Raninagar', 'রাণীনগর'),
    ],
  },
  {
    name: 'Natore',
    bn: 'নাটোর',
    division: 'Rajshahi',
    cx: 136,
    cy: 228,
    thanas: [
      t('Natore Sadar', 'নাটোর সদর'),
      t('Singra', 'সিংড়া'),
      t('Baraigram', 'বড়াইগ্রাম'),
      t('Gurudaspur', 'গুরুদাসপুর'),
      t('Lalpur', 'লালপুর'),
      t('Bagatipara', 'বাগাতিপাড়া'),
    ],
  },
  {
    name: 'Chapainawabganj',
    bn: 'চাঁপাইনবাবগঞ্জ',
    division: 'Rajshahi',
    cx: 80,
    cy: 214,
    thanas: [
      t('Chapainawabganj Sadar', 'চাঁপাইনবাবগঞ্জ সদর'),
      t('Shibganj', 'শিবগঞ্জ'),
      t('Gomastapur', 'গোমস্তাপুর'),
      t('Nachole', 'নাচোল'),
      t('Bholahat', 'ভোলাহাট'),
    ],
  },
  {
    name: 'Joypurhat',
    bn: 'জয়পুরহাট',
    division: 'Rajshahi',
    cx: 138,
    cy: 162,
    thanas: [
      t('Joypurhat Sadar', 'জয়পুরহাট সদর'),
      t('Panchbibi', 'পাঁচবিবি'),
      t('Kalai', 'কালাই'),
      t('Akkelpur', 'আক্কেলপুর'),
      t('Khetlal', 'ক্ষেতলাল'),
    ],
  },

  // ==================== KHULNA DIVISION (10) ====================
  {
    name: 'Khulna',
    bn: 'খুলনা',
    division: 'Khulna',
    cx: 162,
    cy: 422,
    thanas: [
      t('Sonadanga', 'সোনাডাঙ্গা'),
      t('Khalishpur', 'খালিশপুর'),
      t('Daulatpur', 'দৌলতপুর'),
      t('Kotwali', 'কোতোয়ালী'),
      t('Khan Jahan Ali', 'খানজাহান আলী'),
      t('Dumuria', 'ডুমুরিয়া'),
      t('Phultala', 'ফুলতলা'),
      t('Rupsa', 'রূপসা'),
    ],
  },
  {
    name: 'Jashore',
    bn: 'যশোর',
    division: 'Khulna',
    cx: 142,
    cy: 368,
    thanas: [
      t('Jashore Sadar', 'যশোর সদর'),
      t('Benapole', 'বেনাপোল'),
      t('Sharsha', 'শার্শা'),
      t('Jhikargachha', 'ঝিকরগাছা'),
      t('Keshabpur', 'কেশবপুর'),
      t('Abhaynagar', 'অভয়নগর'),
    ],
  },
  {
    name: 'Kushtia',
    bn: 'কুষ্টিয়া',
    division: 'Khulna',
    cx: 140,
    cy: 294,
    thanas: [
      t('Kushtia Sadar', 'কুষ্টিয়া সদর'),
      t('Kumarkhali', 'কুমারখালী'),
      t('Bheramara', 'ভেড়ামারা'),
      t('Mirpur', 'মিরপুর'),
      t('Khoksa', 'খোকসা'),
      t('Daulatpur', 'দৌলতপুর'),
    ],
  },
  {
    name: 'Satkhira',
    bn: 'সাতক্ষীরা',
    division: 'Khulna',
    cx: 122,
    cy: 424,
    thanas: [
      t('Satkhira Sadar', 'সাতক্ষীরা সদর'),
      t('Kaliganj', 'কালীগঞ্জ'),
      t('Shyamnagar', 'শ্যামনগর'),
      t('Tala', 'তালা'),
      t('Kalaroa', 'কলারোয়া'),
      t('Debhata', 'দেবহাটা'),
    ],
  },
  {
    name: 'Bagerhat',
    bn: 'বাগেরহাট',
    division: 'Khulna',
    cx: 186,
    cy: 438,
    thanas: [
      t('Bagerhat Sadar', 'বাগেরহাট সদর'),
      t('Mongla', 'মোংলা'),
      t('Fakirhat', 'ফকিরহাট'),
      t('Morrelganj', 'মোরেলগঞ্জ'),
      t('Kachua', 'কচুয়া'),
      t('Chitalmari', 'চিতলমারী'),
    ],
  },
  {
    name: 'Jhenaidah',
    bn: 'ঝিনাইদহ',
    division: 'Khulna',
    cx: 142,
    cy: 332,
    thanas: [
      t('Jhenaidah Sadar', 'ঝিনাইদহ সদর'),
      t('Shailkupa', 'শৈলকুপা'),
      t('Kaliganj', 'কালীগঞ্জ'),
      t('Harinakunda', 'হরিণাকুন্ডু'),
      t('Kotchandpur', 'কোটচাঁদপুর'),
      t('Maheshpur', 'মহেশপুর'),
    ],
  },
  {
    name: 'Chuadanga',
    bn: 'চুয়াডাঙ্গা',
    division: 'Khulna',
    cx: 118,
    cy: 326,
    thanas: [
      t('Chuadanga Sadar', 'চুয়াডাঙ্গা সদর'),
      t('Alamdanga', 'আলমডাঙ্গা'),
      t('Damurhuda', 'দামুড়হুদা'),
      t('Jibannagar', 'জীবননগর'),
    ],
  },
  {
    name: 'Meherpur',
    bn: 'মেহেরপুর',
    division: 'Khulna',
    cx: 110,
    cy: 298,
    thanas: [
      t('Meherpur Sadar', 'মেহেরপুর সদর'),
      t('Gangni', 'গাংনী'),
      t('Mujibnagar', 'মুজিবনগর'),
    ],
  },
  {
    name: 'Magura',
    bn: 'মাগুরা',
    division: 'Khulna',
    cx: 168,
    cy: 334,
    thanas: [
      t('Magura Sadar', 'মাগুরা সদর'),
      t('Sreepur', 'শ্রীপুর'),
      t('Shalikha', 'শালিখা'),
      t('Mohammadpur', 'মোহাম্মদপুর'),
    ],
  },
  {
    name: 'Narail',
    bn: 'নড়াইল',
    division: 'Khulna',
    cx: 174,
    cy: 368,
    thanas: [
      t('Narail Sadar', 'নড়াইল সদর'),
      t('Lohagara', 'লোহাগড়া'),
      t('Kalia', 'কালিয়া'),
    ],
  },

  // ==================== BARISHAL DIVISION (6) ====================
  {
    name: 'Barishal',
    bn: 'বরিশাল',
    division: 'Barishal',
    cx: 248,
    cy: 422,
    thanas: [
      t('Kotwali', 'কোতোয়ালী'),
      t('Sadar Road', 'সদর রোড'),
      t('Bakerganj', 'বাকেরগঞ্জ'),
      t('Babuganj', 'বাবুগঞ্জ'),
      t('Banaripara', 'বানারীপাড়া'),
      t('Gournadi', 'গৌরনদী'),
      t('Muladi', 'মুলাদী'),
      t('Mehendiganj', 'মেহেন্দিগঞ্জ'),
    ],
  },
  {
    name: 'Patuakhali',
    bn: 'পটুয়াখালী',
    division: 'Barishal',
    cx: 256,
    cy: 468,
    thanas: [
      t('Patuakhali Sadar', 'পটুয়াখালী সদর'),
      t('Kalapara', 'কলাপাড়া'),
      t('Galachipa', 'গলাচিপা'),
      t('Bauphal', 'বাউফল'),
      t('Dashmina', 'দশমিনা'),
      t('Mirzaganj', 'মির্জাগঞ্জ'),
    ],
  },
  {
    name: 'Bhola',
    bn: 'ভোলা',
    division: 'Barishal',
    cx: 282,
    cy: 446,
    thanas: [
      t('Bhola Sadar', 'ভোলা সদর'),
      t('Charfasson', 'চরফ্যাশন'),
      t('Lalmohan', 'লালমোহন'),
      t('Borhanuddin', 'বোরহানউদ্দিন'),
      t('Daulatkhan', 'দৌলতখান'),
      t('Tazumuddin', 'তজুমুদ্দিন'),
    ],
  },
  {
    name: 'Pirojpur',
    bn: 'পিরোজপুর',
    division: 'Barishal',
    cx: 218,
    cy: 446,
    thanas: [
      t('Pirojpur Sadar', 'পিরোজপুর সদর'),
      t('Mathbaria', 'মঠবাড়িয়া'),
      t('Bhandaria', 'ভান্ডারিয়া'),
      t('Nesarabad', 'নেছারাবাদ'),
      t('Nazirpur', 'নাজিরপুর'),
    ],
  },
  {
    name: 'Jhalokati',
    bn: 'ঝালকাঠি',
    division: 'Barishal',
    cx: 232,
    cy: 436,
    thanas: [
      t('Jhalokati Sadar', 'ঝালকাঠি সদর'),
      t('Nalchity', 'নলছিটি'),
      t('Rajapur', 'রাজাপুর'),
      t('Kathalia', 'কাঁঠালিয়া'),
    ],
  },
  {
    name: 'Barguna',
    bn: 'বরগুনা',
    division: 'Barishal',
    cx: 232,
    cy: 478,
    thanas: [
      t('Barguna Sadar', 'বরগুনা সদর'),
      t('Amtali', 'আমতলী'),
      t('Patharghata', 'পাথরঘাটা'),
      t('Betagi', 'বেতাগী'),
      t('Bamna', 'বামনা'),
    ],
  },

  // ==================== SYLHET DIVISION (4) ====================
  {
    name: 'Sylhet',
    bn: 'সিলেট',
    division: 'Sylhet',
    cx: 398,
    cy: 178,
    thanas: [
      t('Kotwali', 'কোতোয়ালী'),
      t('Zindabazar', 'জিন্দাবাজার'),
      t('Amberkhana', 'আম্বরখানা'),
      t('Beanibazar', 'বিয়ানীবাজার'),
      t('Golapganj', 'গোলাপগঞ্জ'),
      t('Bishwanath', 'বিশ্বনাথ'),
      t('Jaintiapur', 'জৈন্তাপুর'),
      t('Companiganj', 'কোম্পানীগঞ্জ'),
    ],
  },
  {
    name: 'Moulvibazar',
    bn: 'মৌলভীবাজার',
    division: 'Sylhet',
    cx: 386,
    cy: 222,
    thanas: [
      t('Moulvibazar Sadar', 'মৌলভীবাজার সদর'),
      t('Sreemangal', 'শ্রীমঙ্গল'),
      t('Kulaura', 'কুলাউড়া'),
      t('Barlekha', 'বড়লেখা'),
      t('Kamalganj', 'কমলগঞ্জ'),
      t('Rajnagar', 'রাজনগর'),
    ],
  },
  {
    name: 'Habiganj',
    bn: 'হবিগঞ্জ',
    division: 'Sylhet',
    cx: 344,
    cy: 236,
    thanas: [
      t('Habiganj Sadar', 'হবিগঞ্জ সদর'),
      t('Madhabpur', 'মাধবপুর'),
      t('Chunarughat', 'চুনারুঘাট'),
      t('Bahubal', 'বাহুবল'),
      t('Nabiganj', 'নবীগঞ্জ'),
      t('Shaistaganj', 'শায়েস্তাগঞ্জ'),
    ],
  },
  {
    name: 'Sunamganj',
    bn: 'সুনামগঞ্জ',
    division: 'Sylhet',
    cx: 342,
    cy: 172,
    thanas: [
      t('Sunamganj Sadar', 'সুনামগঞ্জ সদর'),
      t('Chhatak', 'ছাতক'),
      t('Jagannathpur', 'জগন্নাথপুর'),
      t('Tahirpur', 'তাহিরপুর'),
      t('Derai', 'দিরাই'),
      t('Bishwamvarpur', 'বিশ্বম্ভরপুর'),
    ],
  },

  // ==================== RANGPUR DIVISION (8) ====================
  {
    name: 'Rangpur',
    bn: 'রংপুর',
    division: 'Rangpur',
    cx: 156,
    cy: 108,
    thanas: [
      t('Kotwali', 'কোতোয়ালী'),
      t('Mithapukur', 'মিঠাপুকুর'),
      t('Pirganj', 'পীরগঞ্জ'),
      t('Badarganj', 'বদরগঞ্জ'),
      t('Gangachara', 'গংগাচড়া'),
      t('Kaunia', 'কাউনিয়া'),
      t('Pirgachha', 'পীরগাছা'),
      t('Taraganj', 'তারাগঞ্জ'),
    ],
  },
  {
    name: 'Dinajpur',
    bn: 'দিনাজপুর',
    division: 'Rangpur',
    cx: 112,
    cy: 122,
    thanas: [
      t('Dinajpur Sadar', 'দিনাজপুর সদর'),
      t('Parbatipur', 'পার্বতীপুর'),
      t('Birampur', 'বিরামপুর'),
      t('Fulbari', 'ফুলবাড়ী'),
      t('Birganj', 'বীরগঞ্জ'),
      t('Setabganj', 'সেতাবগঞ্জ'),
    ],
  },
  {
    name: 'Kurigram',
    bn: 'কুড়িগ্রাম',
    division: 'Rangpur',
    cx: 200,
    cy: 102,
    thanas: [
      t('Kurigram Sadar', 'কুড়িগ্রাম সদর'),
      t('Ulipur', 'উলিপুর'),
      t('Nageshwari', 'নাগেশ্বরী'),
      t('Bhurungamari', 'ভুরুঙ্গামারী'),
      t('Rajarhat', 'রাজারহাট'),
      t('Chilmari', 'চিলমারী'),
    ],
  },
  {
    name: 'Gaibandha',
    bn: 'গাইবান্ধা',
    division: 'Rangpur',
    cx: 184,
    cy: 142,
    thanas: [
      t('Gaibandha Sadar', 'গাইবান্ধা সদর'),
      t('Gobindaganj', 'গোবিন্দগঞ্জ'),
      t('Sundarganj', 'সুন্দরগঞ্জ'),
      t('Palashbari', 'পলাশবাড়ী'),
      t('Sadullapur', 'সাদুল্লাপুর'),
      t('Saghata', 'সাঘাটা'),
    ],
  },
  {
    name: 'Lalmonirhat',
    bn: 'লালমনিরহাট',
    division: 'Rangpur',
    cx: 174,
    cy: 76,
    thanas: [
      t('Lalmonirhat Sadar', 'লালমনিরহাট সদর'),
      t('Patgram', 'পাটগ্রাম'),
      t('Hatibandha', 'হাতীবান্ধা'),
      t('Kaliganj', 'কালীগঞ্জ'),
      t('Aditmari', 'আদিতমারী'),
    ],
  },
  {
    name: 'Nilphamari',
    bn: 'নীলফামারী',
    division: 'Rangpur',
    cx: 136,
    cy: 76,
    thanas: [
      t('Nilphamari Sadar', 'নীলফামারী সদর'),
      t('Saidpur', 'সৈয়দপুর'),
      t('Domar', 'ডোমার'),
      t('Dimla', 'ডিমলা'),
      t('Jaldhaka', 'জলঢাকা'),
      t('Kishoreganj', 'কিশোরগঞ্জ'),
    ],
  },
  {
    name: 'Thakurgaon',
    bn: 'ঠাকুরগাঁও',
    division: 'Rangpur',
    cx: 88,
    cy: 92,
    thanas: [
      t('Thakurgaon Sadar', 'ঠাকুরগাঁও সদর'),
      t('Pirganj', 'পীরগঞ্জ'),
      t('Ranisankail', 'রাণীশংকৈল'),
      t('Baliadangi', 'বালিয়াডাঙ্গী'),
      t('Haripur', 'হরিপুর'),
    ],
  },
  {
    name: 'Panchagarh',
    bn: 'পঞ্চগড়',
    division: 'Rangpur',
    cx: 110,
    cy: 52,
    thanas: [
      t('Panchagarh Sadar', 'পঞ্চগড় সদর'),
      t('Tetulia', 'তেঁতুলিয়া'),
      t('Boda', 'বোদা'),
      t('Debiganj', 'দেবীগঞ্জ'),
      t('Atwari', 'আটোয়ারী'),
    ],
  },

  // ==================== MYMENSINGH DIVISION (4) ====================
  {
    name: 'Mymensingh',
    bn: 'ময়মনসিংহ',
    division: 'Mymensingh',
    cx: 256,
    cy: 184,
    thanas: [
      t('Mymensingh Sadar', 'ময়মনসিংহ সদর'),
      t('Sadar', 'সদর'),
      t('Trishal', 'ত্রিশাল'),
      t('Muktagacha', 'মুক্তাগাছা'),
      t('Bhaluka', 'ভালুকা'),
      t('Gaffargaon', 'গফরগাঁও'),
      t('Fulbaria', 'ফুলবাড়ীয়া'),
      t('Ishwarganj', 'ঈশ্বরগঞ্জ'),
    ],
  },
  {
    name: 'Jamalpur',
    bn: 'জামালপুর',
    division: 'Mymensingh',
    cx: 218,
    cy: 174,
    thanas: [
      t('Jamalpur Sadar', 'জামালপুর সদর'),
      t('Sarishabari', 'সরিষাবাড়ী'),
      t('Melandaha', 'মেলান্দহ'),
      t('Islampur', 'ইসলামপুর'),
      t('Dewanganj', 'দেওয়ানগঞ্জ'),
      t('Madarganj', 'মাদারগঞ্জ'),
    ],
  },
  {
    name: 'Netrokona',
    bn: 'নেত্রকোণা',
    division: 'Mymensingh',
    cx: 294,
    cy: 168,
    thanas: [
      t('Netrokona Sadar', 'নেত্রকোণা সদর'),
      t('Kendua', 'কেন্দুয়া'),
      t('Durgapur', 'দুর্গাপুর'),
      t('Mohanganj', 'মোহনগঞ্জ'),
      t('Purbadhala', 'পূর্বধলা'),
      t('Atpara', 'আটপাড়া'),
    ],
  },
  {
    name: 'Sherpur',
    bn: 'শেরপুর',
    division: 'Mymensingh',
    cx: 232,
    cy: 148,
    thanas: [
      t('Sherpur Sadar', 'শেরপুর সদর'),
      t('Nalitabari', 'নালিতাবাড়ী'),
      t('Nakla', 'নকলা'),
      t('Jhenaigati', 'ঝিনাইগাতী'),
      t('Sreebardi', 'শ্রীবরদী'),
    ],
  },
];

export function getDistrictsForDivision(division: BangladeshDivision): BdDistrictInfo[] {
  return BANGLADESH_DISTRICTS.filter((d) => d.division === division);
}

export function getDistrictInfo(districtName: string): BdDistrictInfo | undefined {
  const normalized = districtName.trim().toLowerCase();
  return BANGLADESH_DISTRICTS.find(
    (d) =>
      d.name.toLowerCase() === normalized ||
      d.bn.toLowerCase() === normalized ||
      d.name.replace(/’/g, "'").toLowerCase() === normalized.replace(/’/g, "'")
  );
}

export function detectLocationFromBdCatalog(address: string): {
  division: BangladeshDivision;
  district: string;
  thana: string;
  isInsideDhaka: boolean;
} {
  const lower = address.trim().toLowerCase();

  // Check specific Dhaka City thanas first
  const dhakaDist = getDistrictInfo('Dhaka');
  if (dhakaDist) {
    if (lower.includes('dholpur')) {
      return { division: 'Dhaka', district: 'Dhaka', thana: 'Jatrabari', isInsideDhaka: true };
    }
    const matchedDhakaThana = dhakaDist.thanas.find(
      (th) => lower.includes(th.name.toLowerCase()) || lower.includes(th.bn.toLowerCase())
    );
    if (matchedDhakaThana) {
      return {
        division: 'Dhaka',
        district: 'Dhaka',
        thana: matchedDhakaThana.name,
        isInsideDhaka: true,
      };
    }
  }

  // Check common spelling aliases before generic district scan
  if (lower.includes('chittagong') || lower.includes('nasirabad') || lower.includes('khulshi')) {
    return { division: 'Chattogram', district: 'Chattogram', thana: 'Panchlaish', isInsideDhaka: false };
  }
  if (lower.includes('jessore') || lower.includes('benapole')) {
    return { division: 'Khulna', district: 'Jashore', thana: 'Jashore Sadar', isInsideDhaka: false };
  }
  if (lower.includes('comilla') || lower.includes('kandirpar')) {
    return { division: 'Chattogram', district: 'Cumilla', thana: 'Cumilla Sadar', isInsideDhaka: false };
  }
  if (lower.includes('bogra')) {
    return { division: 'Rajshahi', district: 'Bogura', thana: 'Bogura Sadar', isInsideDhaka: false };
  }
  if (lower.includes('barisal')) {
    return { division: 'Barishal', district: 'Barishal', thana: 'Kotwali', isInsideDhaka: false };
  }
  if (lower.includes('cox')) {
    return { division: 'Chattogram', district: 'Cox’s Bazar', thana: 'Cox’s Bazar Sadar', isInsideDhaka: false };
  }

  // Match any of the 64 districts by name or Bengali name
  for (const dist of BANGLADESH_DISTRICTS) {
    if (lower.includes(dist.name.toLowerCase()) || lower.includes(dist.bn.toLowerCase())) {
      const matchedThana =
        dist.thanas.find(
          (th) => lower.includes(th.name.toLowerCase()) || lower.includes(th.bn.toLowerCase())
        )?.name || dist.thanas[0]?.name || 'Sadar';
      return {
        division: dist.division,
        district: dist.name,
        thana: matchedThana,
        isInsideDhaka: dist.name === 'Dhaka',
      };
    }
  }

  // Match any thana across Bangladesh
  for (const dist of BANGLADESH_DISTRICTS) {
    const matchedThana = dist.thanas.find(
      (th) => lower.includes(th.name.toLowerCase()) || lower.includes(th.bn.toLowerCase())
    );
    if (matchedThana) {
      return {
        division: dist.division,
        district: dist.name,
        thana: matchedThana.name,
        isInsideDhaka: dist.name === 'Dhaka',
      };
    }
  }

  return { division: 'Dhaka', district: 'Dhaka', thana: 'Jatrabari', isInsideDhaka: true };
}
