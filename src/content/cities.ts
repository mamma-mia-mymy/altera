/** name | lat | lng | time zone. Enough places to start with; any other place can be typed in by hand. */
const RAW = `Dasmariñas, Philippines|14.3294|120.9367|Asia/Manila
Manila, Philippines|14.5995|120.9842|Asia/Manila
Quezon City, Philippines|14.676|121.0437|Asia/Manila
Makati, Philippines|14.5547|121.0244|Asia/Manila
Pasig, Philippines|14.5764|121.0851|Asia/Manila
Taguig, Philippines|14.5176|121.0509|Asia/Manila
Caloocan, Philippines|14.6507|120.9672|Asia/Manila
Las Piñas, Philippines|14.4445|120.9939|Asia/Manila
Parañaque, Philippines|14.4793|121.0198|Asia/Manila
Marikina, Philippines|14.6507|121.1029|Asia/Manila
Antipolo, Philippines|14.5865|121.1753|Asia/Manila
Bacoor, Philippines|14.459|120.929|Asia/Manila
Imus, Philippines|14.4297|120.9367|Asia/Manila
Tagaytay, Philippines|14.1153|120.9621|Asia/Manila
Calamba, Philippines|14.2117|121.1653|Asia/Manila
Batangas City, Philippines|13.7565|121.0583|Asia/Manila
Lipa, Philippines|13.9411|121.1631|Asia/Manila
Lucena, Philippines|13.9314|121.6172|Asia/Manila
Angeles, Philippines|15.145|120.5887|Asia/Manila
San Fernando, Pampanga, Philippines|15.0286|120.6898|Asia/Manila
Olongapo, Philippines|14.8386|120.2842|Asia/Manila
Baguio, Philippines|16.4023|120.596|Asia/Manila
Dagupan, Philippines|16.0433|120.3333|Asia/Manila
Tuguegarao, Philippines|17.6132|121.727|Asia/Manila
Naga, Philippines|13.6218|123.1948|Asia/Manila
Legazpi, Philippines|13.1391|123.7438|Asia/Manila
Puerto Princesa, Philippines|9.7392|118.7353|Asia/Manila
Iloilo City, Philippines|10.7202|122.5621|Asia/Manila
Bacolod, Philippines|10.6765|122.9509|Asia/Manila
Cebu City, Philippines|10.3157|123.8854|Asia/Manila
Dumaguete, Philippines|9.3068|123.3054|Asia/Manila
Tacloban, Philippines|11.2543|124.96|Asia/Manila
Cagayan de Oro, Philippines|8.4542|124.6319|Asia/Manila
Butuan, Philippines|8.9475|125.5406|Asia/Manila
Davao City, Philippines|7.1907|125.4553|Asia/Manila
General Santos, Philippines|6.1164|125.1716|Asia/Manila
Zamboanga City, Philippines|6.9214|122.079|Asia/Manila
Singapore|1.3521|103.8198|Asia/Singapore
Kuala Lumpur, Malaysia|3.139|101.6869|Asia/Kuala_Lumpur
Jakarta, Indonesia|-6.2088|106.8456|Asia/Jakarta
Bangkok, Thailand|13.7563|100.5018|Asia/Bangkok
Ho Chi Minh City, Vietnam|10.8231|106.6297|Asia/Ho_Chi_Minh
Hong Kong|22.3193|114.1694|Asia/Hong_Kong
Taipei, Taiwan|25.033|121.5654|Asia/Taipei
Shanghai, China|31.2304|121.4737|Asia/Shanghai
Tokyo, Japan|35.6762|139.6503|Asia/Tokyo
Osaka, Japan|34.6937|135.5023|Asia/Tokyo
Seoul, South Korea|37.5665|126.978|Asia/Seoul
Mumbai, India|19.076|72.8777|Asia/Kolkata
Delhi, India|28.7041|77.1025|Asia/Kolkata
Dubai, UAE|25.2048|55.2708|Asia/Dubai
Riyadh, Saudi Arabia|24.7136|46.6753|Asia/Riyadh
Doha, Qatar|25.2854|51.531|Asia/Qatar
Istanbul, Türkiye|41.0082|28.9784|Europe/Istanbul
Cairo, Egypt|30.0444|31.2357|Africa/Cairo
Nairobi, Kenya|-1.2921|36.8219|Africa/Nairobi
Lagos, Nigeria|6.5244|3.3792|Africa/Lagos
Johannesburg, South Africa|-26.2041|28.0473|Africa/Johannesburg
London, United Kingdom|51.5074|-0.1278|Europe/London
Dublin, Ireland|53.3498|-6.2603|Europe/Dublin
Paris, France|48.8566|2.3522|Europe/Paris
Madrid, Spain|40.4168|-3.7038|Europe/Madrid
Lisbon, Portugal|38.7223|-9.1393|Europe/Lisbon
Rome, Italy|41.9028|12.4964|Europe/Rome
Berlin, Germany|52.52|13.405|Europe/Berlin
Amsterdam, Netherlands|52.3676|4.9041|Europe/Amsterdam
Stockholm, Sweden|59.3293|18.0686|Europe/Stockholm
Athens, Greece|37.9838|23.7275|Europe/Athens
New York, USA|40.7128|-74.006|America/New_York
Chicago, USA|41.8781|-87.6298|America/Chicago
Houston, USA|29.7604|-95.3698|America/Chicago
Los Angeles, USA|34.0522|-118.2437|America/Los_Angeles
San Francisco, USA|37.7749|-122.4194|America/Los_Angeles
Honolulu, USA|21.3069|-157.8583|Pacific/Honolulu
Toronto, Canada|43.6532|-79.3832|America/Toronto
Vancouver, Canada|49.2827|-123.1207|America/Vancouver
Mexico City, Mexico|19.4326|-99.1332|America/Mexico_City
São Paulo, Brazil|-23.5505|-46.6333|America/Sao_Paulo
Buenos Aires, Argentina|-34.6037|-58.3816|America/Argentina/Buenos_Aires
Sydney, Australia|-33.8688|151.2093|Australia/Sydney
Melbourne, Australia|-37.8136|144.9631|Australia/Melbourne
Perth, Australia|-31.9505|115.8605|Australia/Perth
Auckland, New Zealand|-36.8509|174.7645|Pacific/Auckland`;
export const CITIES = RAW.split('\n').map((l) => { const [name, lat, lng, tz] = l.split('|'); return { name, lat: +lat, lng: +lng, tz }; });
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const findCity = (q: string) => { const t = plain(q.trim()); return t ? CITIES.filter((c) => plain(c.name).includes(t)).sort((a, b) => +plain(b.name).startsWith(t) - +plain(a.name).startsWith(t)).slice(0, 6) : []; };
