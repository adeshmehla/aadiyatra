/**
 * Detailed Day-by-Day Itineraries with Travel Times, Distance, Sightseeing and Real Practical Advice
 */

export interface ItineraryDay {
  dayNumber: number;
  title: string;
  from: string;
  to: string;
  distanceKm: number;
  drivingTimeHours: string;
  sightseeing: string[];
  overnight: string;
  travelNote: string;
}

export const ITINERARIES: Record<string, ItineraryDay[]> = {
  // ── 1. Shimla & Manali (6N/7D) ──────────────────────────────────────────
  'shimla-manali': [
    {
      dayNumber: 1,
      title: 'Delhi/Chandigarh to Shimla: The Ascent into Pine Country',
      from: 'Delhi / Chandigarh',
      to: 'Shimla',
      distanceKm: 345,
      drivingTimeHours: '7–8 hrs from Delhi (3.5 hrs from Chandigarh)',
      sightseeing: ['Timber Trail Parwanoo cable car viewpoint', 'Solan Brewery Valley', 'Barog Tunnel pass', 'Evening stroll along Mall Road'],
      overnight: 'Shimla',
      travelNote: 'Smooth 4-lane Himalayan expressway until Solan bypass. Stop at Dharampur for fresh steamed momos and hot tea.',
    },
    {
      dayNumber: 2,
      title: 'Colonial Heritage & Kufri Cedar Slopes',
      from: 'Shimla',
      to: 'Kufri & Mashobra',
      distanceKm: 42,
      drivingTimeHours: '2.5 hrs local driving',
      sightseeing: ['Kufri Fun World & Mahasu Peak views', 'Himalayan Nature Park', 'The Ridge & neo-gothic Christ Church', 'Gaiety Theatre heritage walk'],
      overnight: 'Shimla',
      travelNote: 'Mall Road is a designated pedestrian-only zone. Your private cab drops you off at the Tourism Lift elevator.',
    },
    {
      dayNumber: 3,
      title: 'Shimla to Manali: Along the Blue Waters of the Beas',
      from: 'Shimla',
      to: 'Manali',
      distanceKm: 248,
      drivingTimeHours: '6.5–7 hrs through scenic tunnels',
      sightseeing: ['Sundernagar balancing lake', 'Pandoh Dam reservoir viewpoint', 'Hanogi Mata Gorge temple', 'Kullu Shawl weaving handloom clusters'],
      overnight: 'Manali',
      travelNote: 'The new Mandi-Pandoh bypass tunnels have reduced travel time by 90 minutes. Smooth mountain highway with river views.',
    },
    {
      dayNumber: 4,
      title: 'Old Manali Culture, Ancient Temples & Forest Walks',
      from: 'Manali',
      to: 'Local Manali',
      distanceKm: 25,
      drivingTimeHours: '1.5 hrs local transfers',
      sightseeing: ['500-year-old Hadimba Devi Cedar Temple', 'Vashisht hot natural sulphur spring baths', 'Old Manali riverside cafes & bakeries', 'Van Vihar deodar forest nature trail'],
      overnight: 'Manali',
      travelNote: 'Visit Hadimba early morning (9 AM) before crowds arrive to experience true temple serenity amidst giant cedar trees.',
    },
    {
      dayNumber: 5,
      title: 'Solang Valley High Pass & Atal Tunnel Marvel',
      from: 'Manali',
      to: 'Solang & Atal Tunnel Sissu',
      distanceKm: 78,
      drivingTimeHours: '3 hrs round trip',
      sightseeing: ['Solang Valley adventure slopes & cable car ropeway', 'Atal Tunnel (9.02 km engineering marvel)', 'Sissu waterfall & Lahaul valley panorama', 'Anjani Mahadev snow cliff walk'],
      overnight: 'Manali',
      travelNote: 'Cross into the Lahaul valley via Atal Tunnel. The dramatic change from green Kullu pine slopes to barren Tibetan topography in 10 minutes is unforgettable.',
    },
    {
      dayNumber: 6,
      title: 'Naggar Heritage Castle & Tranquil Apple Orchards',
      from: 'Manali',
      to: 'Naggar & Kullu',
      distanceKm: 45,
      drivingTimeHours: '2 hrs round trip',
      sightseeing: ['Historic Naggar Castle (Himachali-Kathkuni wooden architecture)', 'Nicholas Roerich Russian Art Gallery & Himalayan estate', 'Jana Waterfall with traditional local Himachali Siddu lunch', 'Evening shopping at Tibetan Market'],
      overnight: 'Manali',
      travelNote: 'Try the traditional steamed Siddu with ghee at Jana Waterfall village for an authentic local culinary highlight.',
    },
    {
      dayNumber: 7,
      title: 'Descent to Chandigarh / Delhi: Journey Home',
      from: 'Manali',
      to: 'Chandigarh / Delhi',
      distanceKm: 310,
      drivingTimeHours: '7–8 hrs to Chandigarh (11 hrs to Delhi)',
      sightseeing: ['Kullu Valley river views', 'Bilaspur lakeside road', 'Kiratpur highway connection'],
      overnight: 'Home / Transit',
      travelNote: 'Early morning 7:30 AM departure ensures smooth descent and timely connection with flights or trains.',
    },
  ],

  // ── 2. Manali, Kasol & Parvati Valley (5N/6D) ───────────────────────────
  'manali-kasol': [
    {
      dayNumber: 1,
      title: 'Delhi/Chandigarh to Parvati Valley Kasol',
      from: 'Delhi / Chandigarh',
      to: 'Kasol',
      distanceKm: 490,
      drivingTimeHours: '9–10 hrs from Delhi (6 hrs from Chandigarh)',
      sightseeing: ['Mandi river bridge', 'Bhuntar river confluence', 'Entry into tranquil Parvati pine valley', 'Evening campfire beside roaring Parvati river'],
      overnight: 'Kasol',
      travelNote: 'Take the scenic right fork at Bhuntar into Parvati Valley. The pine scent and crisp mountain air are immediate.',
    },
    {
      dayNumber: 2,
      title: 'Chalal Pine Trail & Sacred Hot Springs of Manikaran',
      from: 'Kasol',
      to: 'Manikaran & Chalal',
      distanceKm: 18,
      drivingTimeHours: '1 hr local transfers',
      sightseeing: ['Chalal suspension footbridge and riverside pine trail', 'Historic Manikaran Sahib Gurudwara and steaming hot sulphur springs', 'Shiva rock temple in Manikaran', 'Israeli cafes and fresh cinnamon rolls in Kasol'],
      overnight: 'Kasol',
      travelNote: 'Walk barefoot on the naturally heated stone floors of Manikaran Gurudwara and enjoy the world-famous communal Langar.',
    },
    {
      dayNumber: 3,
      title: 'Parvati Valley to Manali via Naggar Castle',
      from: 'Kasol',
      to: 'Manali',
      distanceKm: 76,
      drivingTimeHours: '2.5 hrs scenic drive',
      sightseeing: ['Naggar Castle timber-and-stone courtyard', 'Roerich Russian estate garden', 'Kullu river rafting launch site', 'Old Manali evening market'],
      overnight: 'Manali',
      travelNote: 'Stop at Kullu for a thrilling 7 km white water rafting run on the Beas river if you crave adventure.',
    },
    {
      dayNumber: 4,
      title: 'Atal Tunnel, Sissu & Solang Valley Heights',
      from: 'Manali',
      to: 'Atal Tunnel & Sissu',
      distanceKm: 80,
      drivingTimeHours: '3 hrs round trip',
      sightseeing: ['World longest high-altitude tunnel (Atal Tunnel)', 'Sissu Palden waterfall in Lahaul', 'Solang Valley ropeway and paragliding launch', 'Jogini Waterfall hike option'],
      overnight: 'Manali',
      travelNote: 'Carry a light windcheater jacket; the winds exiting the north portal of Atal Tunnel are brisk even in summer.',
    },
    {
      dayNumber: 5,
      title: 'Hadimba Devi, Vashisht Springs & Cafe Hopping',
      from: 'Manali',
      to: 'Old Manali',
      distanceKm: 20,
      drivingTimeHours: '1.5 hrs local driving',
      sightseeing: ['Hadimba Devi cedar temple', 'Manu Maharishi ancient temple in Old Manali', 'Natural hot spring dip at Vashisht', 'Live acoustic music in Old Manali evening cafes'],
      overnight: 'Manali',
      travelNote: 'Relaxed morning pace designed for travelers who love scenic cafe decks, artisanal coffee, and mountain reading.',
    },
    {
      dayNumber: 6,
      title: 'Descent through Beas Canyon and Return Home',
      from: 'Manali',
      to: 'Delhi / Chandigarh',
      distanceKm: 310,
      drivingTimeHours: '8–10 hrs',
      sightseeing: ['Beas river canyon drive', 'Highway orchards', 'Drop-off at airport or railway station'],
      overnight: 'Home / Transit',
      travelNote: 'Your chauffeur coordinates the return journey with comfortable meal breaks along the expressway.',
    },
  ],

  // ── 3. Dharamshala, Bir Billing & Dalhousie (6N/7D) ─────────────────────
  'dharamshala-bir-khajjiar': [
    {
      dayNumber: 1,
      title: 'Delhi/Chandigarh to Dharamshala: Foothills of the Dhauladhar',
      from: 'Delhi / Chandigarh',
      to: 'Dharamshala (McLeod Ganj)',
      distanceKm: 470,
      drivingTimeHours: '9 hrs from Delhi (5 hrs from Chandigarh)',
      sightseeing: ['Kangra Valley green terrace fields', 'Dharamsala Cricket Stadium (HPCA) with snowy backdrop', 'Evening stroll in McLeod Ganj temple town'],
      overnight: 'Dharamshala',
      travelNote: 'The sight of the snow-clad Dhauladhar wall rising 4,000 meters straight up from the Kangra tea gardens is one of India most dramatic vistas.',
    },
    {
      dayNumber: 2,
      title: 'Tibetan Heritage, Tsuglagkhang & Bhagsu Falls',
      from: 'Dharamshala',
      to: 'McLeod Ganj Local',
      distanceKm: 25,
      drivingTimeHours: '1.5 hrs local transfers',
      sightseeing: ['Dalai Lama Temple Complex (Tsuglagkhang)', 'Tibet Museum & Namgyal Monastery', 'Bhagsunag ancient Shiva temple & mountain waterfall', 'St. John in the Wilderness neo-gothic church in cedar woods'],
      overnight: 'Dharamshala',
      travelNote: 'Spin the giant golden prayer wheels along the Kora meditation circuit around the Dalai Lama temple complex.',
    },
    {
      dayNumber: 3,
      title: 'Day Excursion to Bir Billing: World Capital of Paragliding',
      from: 'Dharamshala',
      to: 'Bir Billing',
      distanceKm: 65,
      drivingTimeHours: '2 hrs each way',
      sightseeing: ['Billing high takeoff ridge (2,400m altitude)', 'Bir Tibetan Colony and Chokling Monastery', 'Palpung Sherabling Monastery in pine forest', 'Watching paragliders land at sunset'],
      overnight: 'Dharamshala',
      travelNote: 'Tandem paragliding flight with certified pilot from Billing to Bir landing site is available as an optional add-on.',
    },
    {
      dayNumber: 4,
      title: 'Scenic Transfer to Dalhousie & Colonial Ridge',
      from: 'Dharamshala',
      to: 'Dalhousie',
      distanceKm: 120,
      drivingTimeHours: '3.5–4 hrs scenic mountain drive',
      sightseeing: ['Shahpur and Sihunta mountain valleys', 'Subhash Baoli serene viewpoint', 'St. John Church at Gandhi Chowk Dalhousie', 'Panchpula memorial mountain stream'],
      overnight: 'Dalhousie',
      travelNote: 'Dalhousie is tranquil and quieter than other hill stations, retaining magnificent old British oak and rhododendron lanes.',
    },
    {
      dayNumber: 5,
      title: 'Khajjiar: The Mini Switzerland of India & Kalatop Wildlife',
      from: 'Dalhousie',
      to: 'Khajjiar & Kalatop',
      distanceKm: 48,
      drivingTimeHours: '2.5 hrs round trip',
      sightseeing: ['Khajjiar green saucer meadow and floating island lake', '12th-century wooden Khajji Nag serpent temple', 'Kalatop Wildlife Sanctuary dense cedar walking path', 'Horse riding on the alpine meadow'],
      overnight: 'Dalhousie',
      travelNote: 'Walk inside Kalatop sanctuary if you enjoy quiet walking beneath towering 100-foot Himalayan deodars.',
    },
    {
      dayNumber: 6,
      title: 'Chamba Heritage Valley & River Ravi',
      from: 'Dalhousie',
      to: 'Chamba',
      distanceKm: 52,
      drivingTimeHours: '2 hrs each way',
      sightseeing: ['Laxmi Narayan 1,000-year-old stone temple complex', 'Bhuri Singh Museum of miniature Kangra paintings', 'Chamba Chaugan green town square', 'Handcrafted Chamba chappals and rumaal embroidery'],
      overnight: 'Dalhousie',
      travelNote: 'The distinct architectural style of Chamba temples dates back to the 10th century Maru dynasty.',
    },
    {
      dayNumber: 7,
      title: 'Descent via Pathankot and Return Journey',
      from: 'Dalhousie',
      to: 'Chandigarh / Delhi',
      distanceKm: 315,
      drivingTimeHours: '6.5 hrs to Chandigarh (10 hrs to Delhi)',
      sightseeing: ['Pathankot plains connection', 'Expressway return journey'],
      overnight: 'Home / Transit',
      travelNote: 'Descent to Pathankot takes just 2 hours, making this an easy and relaxing return journey.',
    },
  ],

  // ── 4. Spiti Valley High-Altitude Expedition (8N/9D) ────────────────────
  'spiti-valley-expedition': [
    {
      dayNumber: 1,
      title: 'Chandigarh to Narkanda: Across Apple Country',
      from: 'Chandigarh',
      to: 'Narkanda',
      distanceKm: 175,
      drivingTimeHours: '5 hrs',
      sightseeing: ['Shimla bypass', 'Fagu apple terraces', 'Hatu Peak ancient wooden temple (3,400m) with 360° snow peak vistas'],
      overnight: 'Narkanda',
      travelNote: 'Gentle first-day elevation gain helps your body start acclimatizing smoothly before entering Kinnaur.',
    },
    {
      dayNumber: 2,
      title: 'Narkanda to Sangla Valley & Baspa River',
      from: 'Narkanda',
      to: 'Sangla',
      distanceKm: 160,
      drivingTimeHours: '6 hrs through Sutlej Canyon',
      sightseeing: ['Taranda Dhank cliff-hanging highway carved through rock', 'Entry into tribal Kinnaur', 'Chitkul: the last inhabited Indian village before Tibet border', 'Baspa River clear glacial waters'],
      overnight: 'Sangla',
      travelNote: 'Drive through the iconic Kinnaur cliff road. Stop at Chitkul for a walk by the river and photos at the "Hindustan ka Aakhri Dhaba".',
    },
    {
      dayNumber: 3,
      title: 'Sangla to Kalpa: Sacred Kinnaur Kailash View',
      from: 'Sangla',
      to: 'Kalpa',
      distanceKm: 50,
      drivingTimeHours: '2 hrs',
      sightseeing: ['Kamru Fort in Sangla', 'Suicide Point rock spur in Kalpa', 'Rogi traditional Kinnauri village with wooden carvings', 'Golden sunrise and sunset on the sacred Kinnaur Kailash Shiva rock monolith (6,050m)'],
      overnight: 'Kalpa',
      travelNote: 'Kalpa offers what is widely regarded as one of the top 3 mountain viewpoints on Earth.',
    },
    {
      dayNumber: 4,
      title: 'Kalpa to Tabo: Entering the Cold Desert of Spiti',
      from: 'Kalpa',
      to: 'Tabo',
      distanceKm: 150,
      drivingTimeHours: '6 hrs',
      sightseeing: ['Khab: confluence of emerald Spiti and muddy Sutlej rivers', 'Nako glacial lake & ancient Buddhist village', 'Gue village: 500-year-old naturally preserved meditating monk mummy', 'Entry into barren Tibetan plateau landscape'],
      overnight: 'Tabo',
      travelNote: 'The tree line ends past Nako. Ensure you stay well hydrated with warm water throughout the day.',
    },
    {
      dayNumber: 5,
      title: '1,000-Year Tabo Monastery, Dhankar Cliff & Kaza',
      from: 'Tabo',
      to: 'Kaza',
      distanceKm: 65,
      drivingTimeHours: '3 hrs with sightseeing',
      sightseeing: ['Tabo Monastery (UNESCO World Heritage founded in 996 AD with ancient frescoes)', 'Dhankar Monastery perched precariously on wind-carved mud spires', 'Dhankar Lake hike option', 'Arrival in Kaza, headquarters of Spiti Valley'],
      overnight: 'Kaza',
      travelNote: 'Tabo is often called the "Ajanta of the Himalayas" for its pristine 10th-century wall paintings and clay statues.',
    },
    {
      dayNumber: 6,
      title: 'The High Villages: Hikkim, Komic, Langza & Key Fortress',
      from: 'Kaza',
      to: 'High Spiti Circuit',
      distanceKm: 60,
      drivingTimeHours: '4 hrs mountain circuit',
      sightseeing: ['Key Gompa fortress monastery complex (11th century)', 'Hikkim: world highest operational post office (4,440m)', 'Komic: world highest village with a motorable road (4,587m)', 'Langza: giant Buddha statue overlooking snow mountains & marine fossils'],
      overnight: 'Kaza',
      travelNote: 'Post postcards to friends and family directly from the Hikkim post office with the special high-altitude postal seal.',
    },
    {
      dayNumber: 7,
      title: 'Kaza to the Sacred Turquoise Chandratal Lake',
      from: 'Kaza',
      to: 'Chandratal Lake',
      distanceKm: 95,
      drivingTimeHours: '4.5 hrs across Kunzum Pass',
      sightseeing: ['Losar: last Spiti valley village', 'Kunzum La high mountain pass (4,590m) with Kunzum Mata stupa circumambulation', 'Chandratal "Moon Lake" crystal turquoise glacial waters at 4,300m'],
      overnight: 'Chandratal Deluxe Camps / Batal',
      travelNote: 'Vehicles park 1.5 km before Chandratal Lake. A gentle, level 25-minute walk brings you to the magical lake edge.',
    },
    {
      dayNumber: 8,
      title: 'Chandratal across Chhatru & Atal Tunnel to Manali',
      from: 'Chandratal',
      to: 'Manali',
      distanceKm: 115,
      drivingTimeHours: '6 hrs of rugged high-mountain track',
      sightseeing: ['Chhatru and Gramphu rugged glacial river crossings', 'Crossing the Chandra river gorge', 'Atal Tunnel exit into green Manali valley', 'Hot shower and celebration dinner in Manali'],
      overnight: 'Manali',
      travelNote: 'This leg features real off-road adventure through glacial stream beds handled expertly by your veteran 4x4 hill chauffeur.',
    },
    {
      dayNumber: 9,
      title: 'Descent from Manali to Chandigarh: Expedition Complete',
      from: 'Manali',
      to: 'Chandigarh / Delhi',
      distanceKm: 310,
      drivingTimeHours: '7 hrs to Chandigarh',
      sightseeing: ['Kullu Valley', 'Pandoh bypass', 'Drop off at airport / railway station with unforgettable memories'],
      overnight: 'Home',
      travelNote: 'Complete the grand Trans-Himalayan circuit leaving you with memories of one of the planet grandest road trips.',
    },
  ],
};

// Fallback generator for packages that do not have custom day-by-day itineraries yet
export const getItineraryForPackage = (packageSlug: string, nightsCount: number): ItineraryDay[] => {
  if (ITINERARIES[packageSlug]) {
    return ITINERARIES[packageSlug];
  }

  // Generate sensible generic itinerary for any package
  const days: ItineraryDay[] = [];
  const totalDays = nightsCount + 1;

  for (let i = 1; i <= totalDays; i++) {
    if (i === 1) {
      days.push({
        dayNumber: 1,
        title: 'Departure & Scenic Ascent into the Himalayas',
        from: 'Pickup City',
        to: 'First Mountain Base',
        distanceKm: 280,
        drivingTimeHours: '6–7 hrs',
        sightseeing: ['Foothills highway drive', 'Scenic riverside tea stop', 'Evening arrival and check-in'],
        overnight: 'Mountain Hotel',
        travelNote: 'Relaxed first day allowing comfortable settling into the cooler mountain climate.',
      });
    } else if (i === totalDays) {
      days.push({
        dayNumber: i,
        title: 'Descent and Return Journey Home',
        from: 'Mountain Destination',
        to: 'Drop-off City',
        distanceKm: 290,
        drivingTimeHours: '7–8 hrs',
        sightseeing: ['Valley viewpoint stop', 'Souvenir shopping', 'Transfer to airport / railway station'],
        overnight: 'Home / Transit',
        travelNote: 'Early morning start ensures stress-free transit connections.',
      });
    } else {
      days.push({
        dayNumber: i,
        title: `Day ${i}: Local Exploration, Viewpoints & Mountain Walks`,
        from: 'Local Area',
        to: 'Sightseeing Circuit',
        distanceKm: 40,
        drivingTimeHours: '2–3 hrs local touring',
        sightseeing: ['Ancient heritage temple visit', 'Panoramic valley viewpoint', 'Local market & cafe stroll'],
        overnight: 'Mountain Hotel',
        travelNote: 'Dedicated private cab available for your party convenience throughout the day.',
      });
    }
  }

  return days;
};
