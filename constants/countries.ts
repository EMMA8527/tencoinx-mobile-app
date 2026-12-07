export interface StateInfo {
  name: string;
  cities: string[];
}

export interface CountryStates {
  [countryCode: string]: StateInfo[];
}

export const countryStates: CountryStates = {
  NG: [
    { name: 'Lagos', cities: ['Ikeja', 'Lekki', 'Victoria Island', 'Surulere', 'Ikorodu', 'Ajah', 'Yaba'] },
    { name: 'Abuja FCT', cities: ['Garki', 'Wuse', 'Maitama', 'Asokoro', 'Gwarimpa', 'Kubwa'] },
    { name: 'Rivers', cities: ['Port Harcourt', 'Obio-Akpor', 'Eleme', 'Bonny'] },
    { name: 'Kano', cities: ['Kano City', 'Nassarawa', 'Fagge', 'Dala'] },
    { name: 'Oyo', cities: ['Ibadan', 'Ogbomoso', 'Oyo Town', 'Iseyin'] },
    { name: 'Ogun', cities: ['Abeokuta', 'Sagamu', 'Ijebu Ode', 'Ota'] },
    { name: 'Enugu', cities: ['Enugu City', 'Nsukka', 'Agbani'] },
    { name: 'Delta', cities: ['Warri', 'Asaba', 'Sapele', 'Ughelli'] },
    { name: 'Edo', cities: ['Benin City', 'Auchi', 'Ekpoma'] },
    { name: 'Kaduna', cities: ['Kaduna City', 'Zaria', 'Kafanchan'] },
    { name: 'Anambra', cities: ['Awka', 'Onitsha', 'Nnewi'] },
    { name: 'Imo', cities: ['Owerri', 'Orlu', 'Okigwe'] },
  ],
  GH: [
    { name: 'Greater Accra', cities: ['Accra', 'Tema', 'Madina', 'Nungua', 'Teshie'] },
    { name: 'Ashanti', cities: ['Kumasi', 'Obuasi', 'Ejisu', 'Mampong'] },
    { name: 'Western', cities: ['Takoradi', 'Sekondi', 'Tarkwa'] },
    { name: 'Central', cities: ['Cape Coast', 'Winneba', 'Kasoa'] },
    { name: 'Eastern', cities: ['Koforidua', 'Nkawkaw', 'Nsawam'] },
    { name: 'Northern', cities: ['Tamale', 'Yendi', 'Damongo'] },
    { name: 'Volta', cities: ['Ho', 'Keta', 'Hohoe'] },
  ],
  KE: [
    { name: 'Nairobi', cities: ['Nairobi CBD', 'Westlands', 'Karen', 'Eastleigh', 'Kilimani'] },
    { name: 'Mombasa', cities: ['Mombasa City', 'Nyali', 'Likoni', 'Changamwe'] },
    { name: 'Kisumu', cities: ['Kisumu City', 'Ahero', 'Maseno'] },
    { name: 'Nakuru', cities: ['Nakuru City', 'Naivasha', 'Gilgil'] },
    { name: 'Kiambu', cities: ['Thika', 'Ruiru', 'Kiambu Town', 'Limuru'] },
    { name: 'Uasin Gishu', cities: ['Eldoret', 'Turbo', 'Burnt Forest'] },
    { name: 'Machakos', cities: ['Machakos Town', 'Athi River', 'Kangundo'] },
  ],
  ZA: [
    { name: 'Gauteng', cities: ['Johannesburg', 'Pretoria', 'Sandton', 'Soweto', 'Centurion'] },
    { name: 'Western Cape', cities: ['Cape Town', 'Stellenbosch', 'Paarl', 'George'] },
    { name: 'KwaZulu-Natal', cities: ['Durban', 'Pietermaritzburg', 'Richards Bay'] },
    { name: 'Eastern Cape', cities: ['Port Elizabeth', 'East London', 'Mthatha'] },
    { name: 'Free State', cities: ['Bloemfontein', 'Welkom', 'Bethlehem'] },
    { name: 'Limpopo', cities: ['Polokwane', 'Tzaneen', 'Mokopane'] },
  ],
  EG: [
    { name: 'Cairo', cities: ['Cairo City', 'Heliopolis', 'Nasr City', 'Maadi', 'Zamalek'] },
    { name: 'Alexandria', cities: ['Alexandria City', 'Borg El Arab', 'Montaza'] },
    { name: 'Giza', cities: ['Giza City', '6th of October', 'Sheikh Zayed'] },
    { name: 'Luxor', cities: ['Luxor City', 'Esna', 'Armant'] },
    { name: 'Aswan', cities: ['Aswan City', 'Kom Ombo', 'Edfu'] },
  ],
  UG: [
    { name: 'Central', cities: ['Kampala', 'Entebbe', 'Mukono', 'Wakiso'] },
    { name: 'Eastern', cities: ['Jinja', 'Mbale', 'Soroti', 'Tororo'] },
    { name: 'Western', cities: ['Mbarara', 'Fort Portal', 'Kabale', 'Kasese'] },
    { name: 'Northern', cities: ['Gulu', 'Lira', 'Arua'] },
  ],
  TZ: [
    { name: 'Dar es Salaam', cities: ['Dar es Salaam City', 'Kinondoni', 'Ilala', 'Temeke'] },
    { name: 'Dodoma', cities: ['Dodoma City', 'Kondoa', 'Mpwapwa'] },
    { name: 'Arusha', cities: ['Arusha City', 'Moshi', 'Karatu'] },
    { name: 'Mwanza', cities: ['Mwanza City', 'Sengerema', 'Geita'] },
    { name: 'Zanzibar', cities: ['Stone Town', 'Nungwi', 'Paje'] },
  ],
  RW: [
    { name: 'Kigali', cities: ['Kigali City', 'Gasabo', 'Kicukiro', 'Nyarugenge'] },
    { name: 'Eastern', cities: ['Rwamagana', 'Kayonza', 'Ngoma'] },
    { name: 'Southern', cities: ['Huye', 'Muhanga', 'Nyanza'] },
    { name: 'Western', cities: ['Rubavu', 'Rusizi', 'Karongi'] },
    { name: 'Northern', cities: ['Musanze', 'Burera', 'Gicumbi'] },
  ],
  CM: [
    { name: 'Centre', cities: ['Yaounde', 'Mbalmayo', 'Obala'] },
    { name: 'Littoral', cities: ['Douala', 'Nkongsamba', 'Edea'] },
    { name: 'West', cities: ['Bafoussam', 'Dschang', 'Mbouda'] },
    { name: 'Northwest', cities: ['Bamenda', 'Kumbo', 'Wum'] },
    { name: 'Southwest', cities: ['Buea', 'Limbe', 'Kumba'] },
  ],
  SN: [
    { name: 'Dakar', cities: ['Dakar City', 'Pikine', 'Guediawaye', 'Rufisque'] },
    { name: 'Thies', cities: ['Thies City', 'Mbour', 'Tivaouane'] },
    { name: 'Saint-Louis', cities: ['Saint-Louis City', 'Richard Toll', 'Dagana'] },
    { name: 'Ziguinchor', cities: ['Ziguinchor City', 'Bignona', 'Oussouye'] },
  ],
  CI: [
    { name: 'Abidjan', cities: ['Abidjan City', 'Cocody', 'Yopougon', 'Plateau', 'Marcory'] },
    { name: 'Yamoussoukro', cities: ['Yamoussoukro City', 'Bouafle'] },
    { name: 'Bouake', cities: ['Bouake City', 'Katiola'] },
    { name: 'San Pedro', cities: ['San Pedro City', 'Sassandra'] },
  ],
  ET: [
    { name: 'Addis Ababa', cities: ['Addis Ababa City', 'Bole', 'Kirkos', 'Arada'] },
    { name: 'Oromia', cities: ['Adama', 'Jimma', 'Bishoftu', 'Shashemene'] },
    { name: 'Amhara', cities: ['Bahir Dar', 'Gondar', 'Dessie'] },
    { name: 'SNNPR', cities: ['Hawassa', 'Arba Minch', 'Wolaita Sodo'] },
    { name: 'Tigray', cities: ['Mekelle', 'Axum', 'Adwa'] },
  ],
  MA: [
    { name: 'Casablanca-Settat', cities: ['Casablanca', 'Mohammedia', 'El Jadida'] },
    { name: 'Rabat-Sale-Kenitra', cities: ['Rabat', 'Sale', 'Kenitra'] },
    { name: 'Marrakech-Safi', cities: ['Marrakech', 'Safi', 'Essaouira'] },
    { name: 'Fes-Meknes', cities: ['Fes', 'Meknes', 'Ifrane'] },
    { name: 'Tanger-Tetouan', cities: ['Tangier', 'Tetouan', 'Chefchaouen'] },
  ],
  DZ: [
    { name: 'Algiers', cities: ['Algiers City', 'Bab El Oued', 'Hussein Dey'] },
    { name: 'Oran', cities: ['Oran City', 'Ain Turk', 'Es Senia'] },
    { name: 'Constantine', cities: ['Constantine City', 'El Khroub', 'Ain Smara'] },
    { name: 'Annaba', cities: ['Annaba City', 'El Bouni', 'Seraidi'] },
  ],
  ZM: [
    { name: 'Lusaka', cities: ['Lusaka City', 'Kafue', 'Chongwe'] },
    { name: 'Copperbelt', cities: ['Kitwe', 'Ndola', 'Mufulira', 'Luanshya'] },
    { name: 'Southern', cities: ['Livingstone', 'Choma', 'Mazabuka'] },
    { name: 'Eastern', cities: ['Chipata', 'Petauke', 'Katete'] },
  ],
  BW: [
    { name: 'South-East', cities: ['Gaborone', 'Tlokweng', 'Mogoditshane'] },
    { name: 'North-East', cities: ['Francistown', 'Tati', 'Tonota'] },
    { name: 'Central', cities: ['Serowe', 'Palapye', 'Mahalapye'] },
    { name: 'North-West', cities: ['Maun', 'Kasane', 'Nata'] },
  ],
  MZ: [
    { name: 'Maputo', cities: ['Maputo City', 'Matola', 'Boane'] },
    { name: 'Gaza', cities: ['Xai-Xai', 'Chokwe', 'Chibuto'] },
    { name: 'Sofala', cities: ['Beira', 'Dondo', 'Gorongosa'] },
    { name: 'Nampula', cities: ['Nampula City', 'Nacala', 'Ilha de Mocambique'] },
  ],
  AO: [
    { name: 'Luanda', cities: ['Luanda City', 'Viana', 'Cacuaco', 'Belas'] },
    { name: 'Benguela', cities: ['Benguela City', 'Lobito', 'Catumbela'] },
    { name: 'Huambo', cities: ['Huambo City', 'Caala', 'Longonjo'] },
    { name: 'Huila', cities: ['Lubango', 'Matala', 'Chibia'] },
  ],
  NA: [
    { name: 'Khomas', cities: ['Windhoek', 'Brakwater', 'Groot Aub'] },
    { name: 'Erongo', cities: ['Walvis Bay', 'Swakopmund', 'Henties Bay'] },
    { name: 'Oshana', cities: ['Oshakati', 'Ondangwa', 'Ongwediva'] },
  ],
  SL: [
    { name: 'Western Area', cities: ['Freetown', 'Waterloo', 'Goderich'] },
    { name: 'Southern', cities: ['Bo', 'Kenema', 'Moyamba'] },
    { name: 'Northern', cities: ['Makeni', 'Port Loko', 'Kambia'] },
    { name: 'Eastern', cities: ['Koidu', 'Kailahun', 'Segbwema'] },
  ],
  US: [
    { name: 'New York', cities: ['New York City', 'Buffalo', 'Albany'] },
    { name: 'California', cities: ['Los Angeles', 'San Francisco', 'San Diego'] },
    { name: 'Texas', cities: ['Houston', 'Dallas', 'Austin', 'San Antonio'] },
    { name: 'Florida', cities: ['Miami', 'Orlando', 'Tampa', 'Jacksonville'] },
  ],
  GB: [
    { name: 'England', cities: ['London', 'Manchester', 'Birmingham', 'Liverpool'] },
    { name: 'Scotland', cities: ['Edinburgh', 'Glasgow', 'Aberdeen'] },
    { name: 'Wales', cities: ['Cardiff', 'Swansea', 'Newport'] },
  ],
};

export function getStatesForCountry(countryCode: string): StateInfo[] {
  return countryStates[countryCode] || [];
}

export function getCitiesForState(countryCode: string, stateName: string): string[] {
  const states = countryStates[countryCode] || [];
  const state = states.find(s => s.name === stateName);
  return state?.cities || [];
}
