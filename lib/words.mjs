import { wordCategories } from "./word-categories.mjs";

// Each deck has three hand-picked rows in order of difficulty. A comma starts a
// new card. Vertical bars introduce accepted alternatives, never extra draws.
const decks = {
  Food: [
    `Pizza, Mango, Biryani|Biriyani|Briyani, Popcorn, Chocolate, Dosa|Dosai, Noodles, Ice cream, Samosa, Pancake,
    Watermelon, Sandwich, Brownie, Pasta, Waffle, Donut|Doughnut, Grapes|Grape, Banana, Strawberry, Burger|Hamburger,
    Apple, Orange, Pineapple, Egg, Bread, Cheese, Honey, Butter, Potato, Tomato,
    Carrot, Onion, Cake, Rice, Milk, Lemon, Soup, Lemonade, Coffee, Yogurt|Yoghurt,
    Corn|Maize, Salt, Sugar, Coconut, Hot dog, French fries|Fries, Peanut, Mushroom, Cucumber, Cookie`,
    `Falafel, Dumpling, Jalebi|Jilebi, Pretzel, Milkshake, Nachos, Avocado, Garlic, Cinnamon, Sushi,
    Taco, Croissant, Pudding, Muffin, Toast, Ketchup, Omelette|Omelet, Pumpkin, Peach, Salad,
    Cashew, Almond, Spinach, Oatmeal, Pine nut, Chickpea|Garbanzo bean, Cherry, Mint, Ginger, Pear,
    Lentil, Kebab|Kabab, Vinegar, Custard, Pistachio, Blackberry, Cabbage, Mayonnaise|Mayo, Raisin, Tofu,
    Pickle, Jelly, Blueberry, Beetroot|Beet, Bell pepper|Capsicum, Peas, Bacon, Coconut water, Chilli|Chili, Broccoli`,
    `Tiramisu, Artichoke, Paprika, Asparagus, Guacamole, Hummus, Macaron, Kimchi, Nutmeg, Eggplant|Brinjal|Aubergine,
    Wasabi, Hazelnut, Kiwi fruit, Quinoa, Pesto, Marmalade, Zucchini|Courgette, Radish, Grapefruit, Granola,
    Fennel, Olive oil, Maple syrup, Saffron, Tater tots, Cheesecake, Apricot, Caviar, Buttermilk, Meringue,
    Parsley, Marshmallow, Pomegranate, Sourdough, Thyme, Sesame, Sauerkraut, Walnut, Mustard, Cauliflower,
    Ravioli, Risotto, Paella, Dragon fruit|Pitaya, Clove, Chive, Celery, Truffle, Fondue, Soy sauce|Soya sauce`,
  ],
  Everyday: [
    `Umbrella, Mirror, Backpack|Rucksack, Toothbrush, Elevator|Lift, Calendar, Pillow, Headphones, Doorbell, Flashlight|Torch,
    Wallet, Scissors, Notebook, Clock, Charger, Sunglasses, Keychain|Keyring, Helmet, Shoelace, Curtains,
    Soap, Toothpaste, Towel, Mug, Sofa|Couch, Carpet, Blanket, Table, Chair, Ladder,
    Bucket, Broom, Bin|Trash can|Dustbin, Sponge, Plate, Spoon, Fork, Bowl, Candle, Mattress,
    Window, Door, Bed, Bottle, Tap|Faucet, Shelf, Comb, Kettle, Fan, Fridge|Refrigerator`,
    `Laundry basket, Doormat, Alarm clock, Shampoo, Wardrobe|Closet, Vase, Extension cord|Extension lead, Cushion, Light bulb, Toothpick,
    Padlock, Thermos|Vacuum flask, Washing machine, Suitcase, Razor, Hair dryer|Blow dryer, Ironing board, Hanger, Mop, Dustpan,
    Oven, Toaster, Blender, Whisk, Hairbrush, Nail clipper, Tissue, Paintbrush, Frying pan, Vacuum cleaner|Vacuum,
    Bubble wrap, Safety pin, Pliers, Hammock, Rolling pin, Water filter, Strainer, Saucepan, Bathrobe, Clothesline`,
    `Plunger, Fuse box, Loofah, Corkscrew, Deodorant, Door hinge, Laundry detergent, Air purifier, Shower cap, Bath mat,
    Duvet, Dish rack, Measuring cup, Peeler, Tweezers, Coaster, Thermostat, Rubber gloves, Grater, Hourglass,
    Incense, Can opener|Tin opener, Flowerpot, Doorstop, Sieve, Hot water bottle, Scent diffuser, Ladle, Tongs, Bottle opener,
    Lint roller, Squeegee, Sewing kit, Chopping board|Cutting board, Footstool, Spatula, Ice cube tray, Drawer handle, Dish soap|Washing up liquid, Pillowcase`,
  ],
  Places: [
    `Library, Airport, Beach, Cinema|Movie theater|Movie theatre, Hospital, Restaurant, Museum, Gym, Railway station|Train station, Zoo,
    Playground, College, Coffee shop|Cafe, Temple, Stadium, Aquarium, Market, Mountain, Garden, Factory,
    Police station, Swimming pool, Pharmacy|Drugstore, Bus stop, School, Bank, Church, Mosque, Farm, Hotel,
    Bakery, Park, Office, Kitchen, Bedroom, Bathroom, Castle, Forest, Shopping mall|Mall, Supermarket`,
    `Fire station, Campsite|Campground, Palace, Bookshop|Bookstore, Courthouse, Barn, Harbour|Harbor, Lighthouse, Bridge, University,
    Garage, Basement, Roof, Balcony, Skate park, Town hall, Post office, Petrol station|Gas station, Food court, Village,
    Theme park|Amusement park, Water park, Hair salon, Workshop, Nursery, Ice rink, Courtyard, Orchard, Picnic spot, Bank vault,
    Tent, City square, Concert hall, Nightclub, Bus depot, Pet shop, Tunnel, Cabin, Tree house, Attic`,
    `Observatory, Planetarium, Embassy, Opera house, Cathedral, Monastery, Mausoleum, Greenhouse, Amphitheatre|Amphitheater, Hostel,
    Auction house, Spa, Souvenir shop, Pawn shop, Marina, Quarry, Wind farm, Art gallery, Recycling centre|Recycling center, Motel,
    Warehouse, Vineyard, Customs office, Brewery, Pottery studio, Radio station, Rooftop terrace, Botanic garden|Botanical garden, Shipyard, Mine,
    Catacomb, Skyscraper, Estate, Toll booth, Sanctuary, Pedestrian crossing, Border checkpoint, Ballroom, Laundromat|Launderette, Ice cream parlour|Ice cream parlor`,
  ],
  Entertainment: [
    `Chess, Karaoke, Podcast, Minecraft, Bowling, Guitar, Roller coaster, Magic trick, Comic book, Treasure hunt,
    Puppet show, Skateboard, Photography, Dance, Painting, Origami, Cartoon, Movie|Film, Circus, Clown,
    Video game, Party, Fireworks, Balloon, Doll, Kite, Puzzle, Toy train, Teddy bear, Hide and seek,
    Concert, Singing, Storybook, Swing, Slide, Ferris wheel, Bingo, Board game, Superhero, Pirate`,
    `Jigsaw puzzle, Bouncy castle, Movie marathon, Stage, Stand-up comedy, Mime, Charades, Rock paper scissors, Crossword, Novel,
    Soap opera, Music video, Dominoes, Fountain show, Trampoline, Face painting, Animal mask, Bumper cars, Juggling, Water balloon,
    Pool table, Shuffleboard, Applause, Photo booth, Magic carpet, Escape room, Laser tag, Hula hoop, Fortune cookie, Fairy tale,
    Ventriloquist, Acrobat, Costume party, Disco ball, Pinball, Talent show, Treasure chest, Seesaw, Parade, Fire eater`,
    `Improvisation|Improv, Screenplay, Limbo, Fan fiction, Reality show, Plot twist, Cliffhanger, Movie trailer, Matinee, Audition,
    Director’s cut, Soundtrack, Flashback, Time travel, Rehearsal, Stunt double, Special effects, Green screen, Animation, Cosplay,
    Silent film, Film festival, Backstage, Opening credits, Autograph, Spoiler, Red carpet, Fan club, Blooper, Cameo,
    Parody, Optical illusion, Stand-in, Slapstick, Satire, Puppeteer, Shadow theatre|Shadow theater, Monologue, Documentary, Sequel`,
  ],
  Nature: [
    `Volcano, Rainbow, Thunder, Waterfall, Cactus, Bamboo, Snowflake, Moon, Coral reef, Desert,
    Coconut tree, Eclipse, Sun, Rain, Cloud, River, Lake, Island, Snow, Wind,
    Flower, Leaf, Tree, Star, Rose, Grass, Stone, Mud, Sand, Wave,
    Sea|Ocean, Pond, Sunflower, Seed, Cave, Hill, Sunrise, Sunset, Lightning, Jungle`,
    `Glacier, Valley, Canyon, Tornado, Fog, Storm, Drought, Earthquake, Flood, Tide,
    Hail, Oak, Maple tree, Lily, Moss, Dust, Pebble, Vine, Twig, Water lily,
    Pine cone, Cliff, Swamp, Spring, Root, Blossom, Iceberg, Meadow, Tulip, Daisy,
    Dandelion, Pine tree, Seashell, Thorn, Coral, Nest, Water droplet, Whirlpool, Breeze, Puddle`,
    `Tundra, Savannah|Savanna, Delta, Estuary, Plateau, Mangrove, Avalanche, Lagoon, Marsh, Geyser,
    Stalactite, Erosion, Archipelago, Peninsula, Dune, Prairie, Oasis, Rainforest, Willow, Permafrost,
    Eucalyptus, Fern, Clover, Redwood, Sequoia, Orchid, Bonsai, Lavender, Reed, Pollen,
    Chrysanthemum, Monsoon, Tsunami, Pumice, Petrified wood, Aftershock, Magma, Dew, Mist, Frost`,
  ],
  "Indian culture": [
    `Diwali|Deepavali, Holi, Raksha Bandhan|Rakhi, Eid, Christmas, Rangoli, Sari|Saree, Kurta, Henna|Mehndi|Mehendi, Yoga,
    Namaste, Chai|Tea, Roti|Chapati|Chapathi, Pani puri|Golgappa|Puchka|Phuchka, Lassi, Idli|Idly, Paratha, Naan, Gulab jamun, Paneer,
    Taj Mahal, Red Fort|Lal Qila, India Gate, Ganga|Ganges, Himalayas, Mumbai|Bombay, Delhi, Goa, Jaipur, Kerala,
    Auto rickshaw|Auto|Tuk tuk, Tiffin, Bangle, Garland, Wedding, Cricket bat, Rickshaw, Banyan tree, Lotus, Diya|Deepak`,
    `Onam, Pongal, Navratri, Dussehra|Vijayadashami, Baisakhi|Vaisakhi, Ganesh Chaturthi, Durga Puja, Makar Sankranti, Janmashtami, Republic Day,
    Dhoti, Sherwani, Dupatta, Bindi, Turban|Pagdi|Pagri, Jhumka, Salwar kameez, Kolam, Ghee, Dhokla,
    Poha, Pav bhaji, Vada pav|Wada pav, Rajma, Chole bhature, Rasgulla|Rosogolla, Kheer, Laddu|Ladoo, Kulfi, Masala chai,
    Golden Temple, Gateway of India, Hawa Mahal, Qutub Minar|Qutb Minar, Howrah Bridge, Charminar, Dal Lake, Thar Desert, Darjeeling, Houseboat`,
    `Bihu, Lohri, Ugadi, Gudi Padwa, Vishu, Kumbh Mela, Thrissur Pooram, Chhath Puja, Rath Yatra, Hornbill Festival,
    Kathak, Kathakali, Kuchipudi, Bharatanatyam|Bharatnatyam, Garba, Bhangra, Dandiya, Odissi, Yakshagana, Lavani,
    Madhubani painting, Warli art, Pashmina, Kalamkari, Chikankari, Khadi, Kolhapuri chappal, Bandhani, Kathputli, Charkha|Spinning wheel,
    Konark Sun Temple, Ajanta Caves, Sanchi Stupa, Rann of Kutch, Sundarbans, Hampi, Kaziranga, Chilika Lake, Andaman Islands, Nilgiri hills,
    Puran poli, Modak, Thepla, Dal baati churma, Litti chokha, Undhiyu, Malai kofta, Appam, Mysore pak, Sandesh`,
  ],
  Bollywood: [
    `Sholay, Dangal, 3 Idiots|Three Idiots, Lagaan, PK, Pathaan|Pathan, Jawan, Barfi, Dhoom, Krrish|Krish,
    Dilwale Dulhania Le Jayenge|DDLJ, Kuch Kuch Hota Hai|KKHH, Kabhi Khushi Kabhie Gham|K3G|Kabhi Khushi Kabhi Gham, Kal Ho Naa Ho|Kal Ho Na Ho, Om Shanti Om, Chennai Express, Jab We Met, Dil Chahta Hai, Queen, Taare Zameen Par|Like Stars on Earth,
    Shah Rukh Khan|SRK, Aamir Khan, Salman Khan, Amitabh Bachchan|Big B, Hrithik Roshan, Ranbir Kapoor, Ranveer Singh, Akshay Kumar, Ajay Devgn|Ajay Devgan, Sanjay Dutt,
    Deepika Padukone, Alia Bhatt, Kajol, Madhuri Dixit, Kareena Kapoor|Kareena Kapoor Khan, Katrina Kaif, Priyanka Chopra|Priyanka Chopra Jonas, Aishwarya Rai|Aishwarya Rai Bachchan, Sridevi, Rekha`,
    `Zindagi Na Milegi Dobara|ZNMD, Yeh Jawaani Hai Deewani|YJHD|Yeh Jawani Hai Deewani, Wake Up Sid, Swades, Rockstar, Munna Bhai MBBS, Hera Pheri, Bhool Bhulaiyaa|Bhool Bhulaiya, Welcome, Golmaal,
    Bajrangi Bhaijaan, Dabangg, Don, Gully Boy, Chak De India, Ra One, Raanjhanaa, Devdas, Kaho Naa Pyaar Hai|Kaho Na Pyar Hai, Main Hoon Na,
    Stree, Andhadhun, Aashiqui 2|Aashiqui Two, Jodhaa Akbar|Jodha Akbar, Padmaavat, Dil To Pagal Hai, Hum Aapke Hain Koun|Hum Aapke Hain Kaun, Veer Zaara, Bodyguard, Kapoor and Sons|Kapoor & Sons,
    Irrfan Khan|Irfan Khan, Anil Kapoor, Saif Ali Khan, Shahid Kapoor, Vicky Kaushal, Varun Dhawan, Vidya Balan, Rani Mukerji|Rani Mukherjee, Juhi Chawla, Anushka Sharma`,
    `Mughal-e-Azam, Mother India, Pyaasa, Kaagaz Ke Phool, Anand, Guide, Pakeezah, Deewaar|Deewar, Amar Akbar Anthony, Mera Naam Joker,
    Masaan, Udaan, The Lunchbox, Kahaani|Kahani, Article 15, Black Friday, Tumbbad, Haider, Maqbool, Omkara,
    Chupke Chupke, Jaane Bhi Do Yaaro, Jo Jeeta Wohi Sikandar, Andaz Apna Apna, Dil Se, Kabhi Haan Kabhi Naa, Sarfarosh, Bombay Velvet, Dil Dhadakne Do, Lootera,
    Sanjay Leela Bhansali, Yash Chopra, Raj Kapoor, Guru Dutt, Rajesh Khanna, Nargis, Shabana Azmi, Naseeruddin Shah, Nawazuddin Siddiqui, Pankaj Tripathi`,
  ],
  Technology: [
    `Phone|Mobile phone|Cell phone|Smartphone, Computer, Laptop, Keyboard, Mouse, Wi-Fi, Camera, Printer, Tablet, Television|TV,
    Email, Text message|SMS, Password, Internet, Website, Selfie, Video call, Emoji, Robot, Battery,
    Screen, Speaker, Microphone|Mic, Remote control|Remote, Video, App|Application, Watch, Cable, Satellite, Radio,
    Calculator, Drone, Touchscreen, Ringtone, Chat, Game console, USB stick|Pen drive|Flash drive, Alarm, QR code, Headset`,
    `Bluetooth, Screenshot, Hashtag, Search engine, Browser, Social media, GPS, Online shopping, Smartwatch, Power bank,
    Notifications, Profile picture, Group chat, Chatbot, E-wallet|Digital wallet, Airplane mode|Flight mode, Silent mode, Memory card, Web camera|Webcam, Projector,
    Signal, Router, Earbuds, SIM card, Fingerprint scanner, Barcode, Download, Video editing, Playlist, Livestream,
    Spam, Ad blocker, Cloud storage, Dark mode, Desktop, Mouse pad, Joystick, Virtual reality|VR, Electric car, Solar panel`,
    `Algorithm, Artificial intelligence|AI, Machine learning, Data centre|Data center, Circuit board, Motherboard, Processor|CPU, Hard drive|Hard disk, Graphics card|GPU, Operating system|OS,
    Source code, Software update, Encryption, Two-factor authentication|2FA, Incognito mode, Augmented reality|AR, Hyperlink, Database, Spreadsheet, Bandwidth,
    Pixel, Screen resolution, Fibre optic cable|Fiber optic cable, Undersea cable, Optical drive, 3D printing|Three dimensional printing, Nanotechnology, Quantum computer, Motion sensor, Wireless charging,
    Autocorrect, Captcha, Digital footprint, Deepfake, E-reader, Open source, Crowdfunding, Virtual assistant, User interface|UI, Noise cancellation`,
  ],
  Animals: [
    `Penguin, Butterfly, Octopus, Dolphin, Peacock, Owl, Firefly, Jellyfish, Cat, Dog,
    Lion, Tiger, Elephant, Monkey, Bear, Horse, Cow, Sheep, Duck, Chicken,
    Pig, Rabbit|Bunny, Snake, Fish, Ant, Bee, Spider, Frog, Ladybird|Ladybug, Turtle,
    Giraffe, Zebra, Kangaroo, Panda, Shark, Whale, Parrot, Donkey, Goat, Camel,
    Crow, Pigeon, Deer, Fox, Wolf, Eagle, Bat, Crocodile, Snail, Mosquito`,
    `Hippopotamus|Hippo, Rhinoceros|Rhino, Flamingo, Goose, Swan, Leopard, Cheetah, Koala, Otter, Crab,
    Lobster, Shrimp|Prawn, Starfish|Sea star, Seahorse, Squid, Seal, Walrus, Stingray, Eel, Beaver,
    Lizard, Chameleon, Squirrel, Rat, Hedgehog, Hamster, Gorilla, Orangutan, Chimpanzee|Chimp, Polar bear,
    Woodpecker, Sparrow, Ostrich, Vulture, Hummingbird, Dragonfly, Grasshopper, Cockroach, Caterpillar, Centipede`,
    `Pangolin, Armadillo, Capybara, Aardvark, Anteater, Platypus, Wombat, Tasmanian devil, Meerkat, Lemur,
    Raccoon, Mongoose, Hyena, Jackal, Jaguar, Puma|Cougar|Mountain lion, Lynx, Gazelle, Alpaca, Sloth,
    Kingfisher, Toucan, Hornbill, Pelican, Heron, Albatross, Emu, Kiwi, Falcon, Puffin,
    Komodo dragon, Salamander, Iguana, Axolotl, Manta ray, Swordfish, Pufferfish, Narwhal, Cuttlefish, Sea urchin`,
  ],
  Travel: [
    `Car, Bus, Train, Bicycle|Bike|Cycle, Motorbike|Motorcycle, Aeroplane|Airplane|Plane, Boat, Ship, Helicopter, Truck|Lorry,
    Taxi|Cab, Van, Scooter, Tractor, Ambulance, Fire engine|Fire truck, Hot air balloon, Rocket, Submarine, Ferry,
    Passport, Ticket, Map, Compass, Luggage|Baggage, Road, Traffic light, Wheel, Seat belt, Key,
    London, Paris, New York|New York City|NYC, Tokyo, Dubai, China, Japan, Australia, Italy, Spain`,
    `Boarding pass, Visa, Pilot, Flight attendant|Cabin crew, Window seat, Runway, Takeoff, Landing, Baggage claim, Security check,
    Motorway|Highway|Freeway, Roundabout, Traffic jam, Road trip, Picnic, Caravan, Kayak, Sailboat, Yacht, Canoe,
    Parachute, Cable car, Tram, Subway|Metro, Ferry terminal, Taxi rank, Lifeboat, Hovercraft, Travel guide, Souvenir,
    Eiffel Tower, Statue of Liberty, Great Wall of China, Mount Everest, Big Ben, Niagara Falls, Sydney Opera House, Colosseum, Tower Bridge, Pyramids of Giza`,
    `Jet lag, Turbulence, Layover|Stopover, Time zone, Currency exchange, Lost luggage, Boarding gate, Duty free, Carry-on|Hand luggage, Travel insurance,
    International date line, Backpacking, Hitchhiking, Scuba diving, Snorkelling|Snorkeling, Whale watching, Safari, Cruise, Ski resort, Expedition,
    Boarding queue, Gondola, Catamaran, Funicular, Monorail, Bullet train, Seaplane, Dog sled, Glider, Camper van,
    Machu Picchu, Angkor Wat, Stonehenge, Mount Fuji, Burj Khalifa, Petra, Acropolis, Great Barrier Reef, Grand Canyon, Leaning Tower of Pisa`,
  ],
  Sports: [
    `Football|Soccer, Cricket, Badminton, Table tennis|Ping pong, Tennis, Basketball, Baseball, Volleyball, Golf, Hockey,
    Running, Swimming, Cycling, Boxing, Wrestling, Skiing, Skating, Surfing, Gymnastics, Karate,
    Ball, Goal, Race, Team, Medal, Trophy, Coach, Whistle, Racket|Racquet, Net,
    Goalkeeper|Goalie, Captain, Winner, Referee, Score, Kick, Throw, Jump, Catch, Finish line`,
    `Marathon, Relay race, High jump, Long jump, Pole vault, Diving, Rowing, Rugby, Handball, Kabaddi,
    Kho kho, Carrom, Softball, Squash, Snooker, Darts, Fencing, Weightlifting, Snowboarding, Rock climbing,
    Wicket, Umpire, Sixer, Yorker, Century, Boundary, Stumps, Leg spin, Run out, Wide ball,
    Penalty kick, Corner kick, Red card, Free throw, Slam dunk, Home run, Tie-break, Knockout, Half-time, Overtime`,
    `Triathlon, Decathlon, Hurdles, Steeplechase, Shot put, Discus, Synchronized swimming|Artistic swimming, Water polo, Curling, Rhythmic gymnastics,
    Bobsleigh|Bobsled, Dressage, Show jumping, Speedway, Cross-country skiing, Pole position, Pit stop, Checkered flag|Chequered flag, Velodrome, Photo finish,
    Hat-trick, Maiden over, Powerplay, Follow-on, Duckworth-Lewis|DLS|Duckworth Lewis Stern, Super over, Offside, Bicycle kick, Nutmeg pass, Golden goal,
    Grand slam, Deuce, Match point, Sudden death, Wild card, Podium, Personal best, World record, Underdog, Qualifier`,
  ],
  School: [
    `Pencil, Eraser|Rubber, Pen, Paper, Book, Desk, Chalk, Blackboard|Chalkboard, Ruler, Crayon,
    Teacher, Student|Pupil, Classroom, Uniform, Homework, Exam|Examination, Lunch box, Bell, School bus, Back row,
    Alphabet, Number, Letter, Drawing, Colour|Color, Circle, Triangle, Square, Rectangle, Line,
    Maths|Math|Mathematics, Counting, History, Geography, English, Art, Schoolyard, Reading, Writing, Spelling`,
    `Pencil case, Sharpener, Whiteboard, Marker, Highlighter, Sticky note, Stapler, Paper clip, Glue, Tape,
    Textbook, Dictionary, Atlas, Globe, Worksheet, Project, Timetable, Report card, Attendance, Assembly,
    Principal|Headteacher, Class monitor, Substitute teacher, Classmate, Best friend, Recess|Break time, Canteen|Cafeteria, Field trip, Sports day, Summer holiday|Summer vacation,
    Quiz, Essay, Debate, Competition, Yearbook, Handwriting, Science fair, Graduation, Detention, Library card`,
    `Protractor, Set square, Graph paper, Abacus, Fountain pen, Binder, Index card, Periodic table, Magnifying glass, Flashcard,
    Syllabus, Curriculum, Semester, Scholarship, Tuition, Internship, Presentation, Dissertation, Cramming, Exchange student,
    Algebra, Geometry, Trigonometry, Calculus, Fraction, Percentage, Probability, Equation, Prime number, Hypotenuse,
    Grammar, Punctuation, Metaphor, Simile, Palindrome, Tongue twister, Synonym, Antonym, Haiku, Rhyme`,
  ],
  Science: [
    `Earth, Mars, Jupiter, Saturn, Venus, Mercury, Neptune, Uranus, Pluto, Space,
    Water, Air, Fire, Ice, Steam, Smoke, Fuel, Magnet, Energy, Heat,
    Heart, Brain, Eye, Ear, Nose, Mouth, Teeth, Bone, Skin, Hair,
    Plant, Animal, Human, Blood, Fingerprint, Shadow, Sound, Glass, Metal, Gold`,
    `Gravity, Planet, Comet, Asteroid, Galaxy, Solar system, Black hole, Astronaut, Telescope, Space station,
    Oxygen, Carbon dioxide|CO2, Hydrogen, Nitrogen, Helium, Acid, Crystal, Diamond, Rust, Electricity,
    Microscope, Test tube, Thermometer, Weighing scale, Laboratory|Lab, Experiment, Fossil, Dinosaur, Skeleton, Muscle,
    Lungs, Liver, Kidney, Stomach, Spine, Pulse, Germ, Virus, Bacteria, Cell`,
    `Milky Way, Nebula, Supernova, Pulsar, Light year, Orbit, Constellation, Aurora|Northern lights|Aurora borealis, Meteorite, Big Bang,
    Atom, Molecule, Electron, Proton, Neutron, Isotope, Element, Compound, Density, Friction,
    Velocity, Inertia, Momentum, Radiation, Static electricity, Refraction, Prism, Wavelength, Frequency, Vibration,
    DNA, Chromosome, Evolution, Photosynthesis, Chlorophyll, Pollination, Ecosystem, Metamorphosis, Osmosis, Fermentation`,
  ],
  Jobs: [
    `Doctor, Nurse, Dentist, Vet|Veterinarian, Farmer, Chef|Cook, Baker, Driver, Bus conductor, Sailor,
    Police officer|Policeman|Policewoman|Cop, Firefighter|Fireman, Soldier, Postman|Mail carrier|Postal worker, Cleaner, Gardener, Plumber, Electrician, Carpenter, Painter,
    Singer, Actor|Actress, Dancer, Writer|Author, Artist, Photographer, Reporter, Magician, Comedian, Newsreader|News anchor,
    Shopkeeper, Waiter|Waitress|Server, Barber, Tailor, Builder, Mechanic, Judge, Lawyer, Engineer, Scientist`,
    `Architect, Designer, Librarian, Accountant, Banker, Travel agent, Receptionist, Secretary, Manager, Salesperson|Salesman,
    Translator, Editor, Poet, Cartoonist, Illustrator, Film director, Model, DJ|Disc jockey, Choreographer, Musician,
    Lifeguard, Tour guide, Hotel porter, Fisherman|Fisher, Delivery rider, Courier, Cashier, Security guard, Locksmith, Jeweller|Jeweler,
    Blacksmith, Potter, Sculptor, Weaver, Florist, Butcher, Beekeeper, Cobbler|Shoemaker, Miner, Park ranger`,
    `Archaeologist|Archeologist, Astronomer, Marine biologist, Meteorologist, Geologist, Botanist, Zoologist, Paleontologist|Palaeontologist, Cartographer, Historian,
    Surgeon, Physiotherapist|Physical therapist, Optician, Pharmacist, Paramedic, Midwife, Nutritionist, Psychologist, Radiologist, Anaesthetist|Anesthesiologist,
    Diplomat, Politician, Detective, Prosecutor, Real estate agent|Realtor, Entrepreneur, Event planner, Consultant, Auctioneer, Curator,
    Software developer|Programmer, Data analyst, Sound engineer, Animator, Screenwriter, Calligrapher, Art restorer, Lighthouse keeper, Air traffic controller, Train dispatcher`,
  ],
  Situations: [
    `Birthday, Surprise, Hug, Handshake, Smile, Laughter, Crying, Yawn, Sneeze, Hiccups,
    Dancing in the rain, First day of school, Losing a tooth, Blowing out candles, Opening a gift, Taking a photo, Making a wish, Waving goodbye, Playing tag, Telling a joke,
    Falling asleep, Waking up, Brushing teeth, Washing dishes, Making breakfast, Walking the dog, Feeding a pet, Cleaning a room, Taking a bath, Getting dressed,
    Happiness, Sadness, Anger, Fear, Hunger, Thirst, Excitement, Boredom, Love, Friendship`,
    `Missing the bus, Flat tyre|Flat tire, Power cut|Power outage|Blackout, Running late, Losing your keys, Dead battery, Wrong number, Locked out, Oversleeping, Getting lost,
    First date, Family reunion, Housewarming, Sleepover, Blind date, Pool party, Double date, Surprise party, Camping, Midnight snack,
    Stage fright, Shyness, Nervousness, Curiosity, Jealousy, Loneliness, Pride, Relief, Confusion, Embarrassment,
    Daydreaming, Snoring, Sleepwalking, Nightmare, Goosebumps, Brain freeze, Sunburn, Car sickness|Motion sickness, Butterflies in your stomach, Tickling`,
    `Awkward silence, Inside joke, Second chance, Secret admirer, Broken promise, Bad timing, Peer pressure, Mixed signals, Culture shock, First impression,
    Déjà vu, Nostalgia, Sarcasm, Irony, Suspicion, Guilt, Gratitude, Homesickness, Frustration, Disappointment,
    Procrastination, Multitasking, Overthinking, Forgetting a name, Texting the wrong person, Talking on mute, Spoiling the ending, Getting caught in a lie, Drawing a blank, Being stood up,
    Beginner’s luck, Last-minute change, Coincidence, Dilemma, False alarm, Undivided attention, Unlucky streak, Misunderstanding, Long-distance friendship, Happy accident`,
  ],
  Fashion: [
    `Shirt, T-shirt, Jeans, Trousers|Pants, Dress, Skirt, Shorts, Jacket, Coat, Sweater|Jumper,
    Socks, Shoes, Sandals, Slippers, Boots, Gloves, Hat, Cap, Scarf, Tie|Necktie,
    Belt, Button, Pocket, Zip|Zipper, Hood, Ring, Necklace, Bracelet, Earrings, Crown,
    Pyjamas|Pajamas, Raincoat, Swimsuit, Handbag|Purse, Hairband, Lipstick, Nail polish, Perfume, Makeup, Mask`,
    `Hoodie, Blazer, Cardigan, Tuxedo, Overalls|Dungarees, Tracksuit, Leggings, Tights, Tank top, Crop top,
    High heels, Trainers|Sneakers, Flip-flops, Bow tie, Mittens, Beanie, Beret, Shawl, Headband, Bandana,
    Cotton, Wool, Silk, Leather, Denim, Velvet, Lace, Stripes, Polka dots, Floral print,
    Foundation, Eyeliner, Mascara, Blush, Hair gel, Ponytail, Braid|Plait, Wig, Hairpin, Brooch`,
    `Waistcoat|Vest, Trench coat, Windbreaker, Poncho, Kimono, Kaftan|Caftan, Kilt, Turtleneck, Jumpsuit, Corduroy,
    Fedora, Sombrero, Visor, Cufflinks, Suspenders|Braces, Pocket square, Loafers, Moccasins, Espadrilles, Clutch bag,
    Chiffon, Linen, Satin, Cashmere, Suede, Polyester, Sequins, Paisley, Plaid, Embroidery,
    Catwalk|Runway show, Dressing room, Mannequin, Alterations, Hemline, Pleats, Lapel, Couture, Tie-dye, Vintage clothing`,
  ],
  Music: [
    `Piano, Drum, Violin, Flute, Trumpet, Saxophone, Harmonica, Chimes, Music box, Tambourine,
    Song, Band, Choir, Nursery rhyme, Lullaby, Birthday song, Duet, Solo, Beat, Melody,
    Pop music|Pop, Rock music, Rap, Jazz, Classical music, Folk song, Disco, Hip-hop, Country music, Opera,
    Whistling, Humming, Clapping, Echo, Noise, Silence, Bass, Tune, Volume, Headbanging`,
    `Sitar, Tabla, Dhol, Harmonium, Shehnai, Veena, Ukulele, Banjo, Cello, Harp,
    Accordion, Bagpipes, Clarinet, Trombone, Xylophone, Cymbals, Maracas, Gong, Recorder, Synthesizer|Synth,
    Orchestra, Conductor, Chorus, Verse, Lyrics, Remix, Cover song, Album, Sound check, Recording studio,
    Ballet, Salsa, Tango, Waltz, Breakdancing, Tap dance, Flamenco, Reggae, Blues, Heavy metal`,
    `Sarangi, Mridangam, Santoor, Bansuri, Ghatam, Raga|Raag, Qawwali, Ghazal, Carnatic music, Hindustani music,
    Oboe, Bassoon, Viola, Double bass, French horn, Tuba, Mandolin, Didgeridoo, Theremin, Harpsichord,
    Metronome, Tuning fork, Sheet music, Treble clef, Chord, Octave, Pitch, Tempo, Rhythm, Harmony,
    Symphony, Sonata, Concerto, Overture, Crescendo, Falsetto, Vibrato, A cappella|Acapella, Brass section, Encore`,
  ],
};

const levels = ["Easy", "Normal", "Hard"];
/** @type {Map<string, readonly string[]>} */
const pools = new Map();
/** @type {Map<string, string>} */
const categories = new Map();
/** @type {Map<string, string>} */
const aliases = new Map();

// Fold Latin accents but preserve meaningful vowel signs in Indic languages.
/** @param {string} text */
export function normalizeWord(text) {
  return text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
    .replace(/[^\p{L}\p{N}\p{M}]/gu, "");
}

for (const [category, rows] of Object.entries(decks)) {
  rows.forEach((row, index) => {
    const words = row.split(",").map((entry) => {
      const [word, ...variants] = entry.trim().split("|");
      categories.set(word, category);
      for (const variant of variants) {
        const key = normalizeWord(variant);
        if (!key || aliases.has(key))
          throw new Error("Invalid alias for " + word);
        aliases.set(key, normalizeWord(word));
      }
      return word;
    });
    pools.set(category + "/" + levels[index], Object.freeze(words));
  });
}

/** @param {string} word */
export function categoryFor(word) {
  return categories.get(word);
}

/** @returns {readonly string[]} */
export function wordPool(category = "Mixed", difficulty = "Normal") {
  const key = category + "/" + difficulty;
  const cached = pools.get(key);
  if (cached) return cached;
  let combined;
  if (category === "Mixed") {
    combined = wordCategories
      .slice(1)
      .flatMap((name) => wordPool(name, difficulty));
  } else if (difficulty === "Mixed") {
    combined = levels.flatMap((level) => wordPool(category, level));
  } else {
    throw new RangeError("Unknown word deck");
  }
  pools.set(key, Object.freeze(combined));
  return combined;
}

/**
 * @param {string} word
 * @param {string} guess
 */
export function matchesWord(word, guess, mode = "Normalized") {
  if (mode === "Exact") return word.toLowerCase() === guess.toLowerCase();
  const answer = normalizeWord(word);
  const attempt = normalizeWord(guess);
  if (!answer || !attempt) return false;
  if (mode !== "Synonyms") return answer === attempt;
  // A custom pack might use a regional spelling as the main answer.
  return (aliases.get(answer) ?? answer) === (aliases.get(attempt) ?? attempt);
}
