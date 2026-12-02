import type { PrayerTimeRow } from '../types/sihli';

export interface TurkeyProvince {
  plate: string;
  name: string;
  longitudeOffsetMin: number; // Relative to central Anatolia reference for realistic solar prayer shift
  districts: string[];
}

export const TURKEY_PROVINCES: TurkeyProvince[] = [
  { plate: '01', name: 'Adana', longitudeOffsetMin: -3, districts: ['Aladağ', 'Ceyhan', 'Çukurova', 'Feke', 'İmamoğlu', 'Karaisalı', 'Karataş', 'Kozan', 'Pozantı', 'Saimbeyli', 'Sarıçam', 'Seyhan', 'Tufanbeyli', 'Yumurtalık', 'Yüreğir'] },
  { plate: '02', name: 'Adıyaman', longitudeOffsetMin: -12, districts: ['Besni', 'Çelikhan', 'Gerger', 'Gölbaşı', 'Kahta', 'Merkez', 'Samsat', 'Sincik', 'Tut'] },
  { plate: '03', name: 'Afyonkarahisar', longitudeOffsetMin: 20, districts: ['Başmakçı', 'Bayat', 'Bolvadin', 'Çay', 'Çobanlar', 'Dazkırı', 'Dinar', 'Emirdağ', 'Evciler', 'Hocalar', 'İhsaniye', 'İscehisar', 'Kızılören', 'Merkez', 'Sandıklı', 'Sinanpaşa', 'Sultandağı', 'Şuhut'] },
  { plate: '04', name: 'Ağrı', longitudeOffsetMin: -30, districts: ['Diyadin', 'Doğubayazıt', 'Eleşkirt', 'Hamur', 'Merkez', 'Patnos', 'Taşlıçay', 'Tutak'] },
  { plate: '05', name: 'Amasya', longitudeOffsetMin: -1, districts: ['Göynücek', 'Gümüşhacıköy', 'Hamamözü', 'Merkez', 'Merzifon', 'Suluova', 'Taşova'] },
  { plate: '06', name: 'Ankara', longitudeOffsetMin: 10, districts: ['Akyurt', 'Altındağ', 'Ayaş', 'Balâ', 'Beypazarı', 'Çamlıdere', 'Çankaya', 'Çubuk', 'Elmadağ', 'Etimesgut', 'Evren', 'Gölbaşı', 'Güdül', 'Haymana', 'Kahramankazan', 'Kalecik', 'Keçiören', 'Kızılcahamam', 'Mamak', 'Nallıhan', 'Polatlı', 'Pursaklar', 'Sincan', 'Şereflikoçhisar', 'Yenimahalle'] },
  { plate: '07', name: 'Antalya', longitudeOffsetMin: 19, districts: ['Akseki', 'Aksu', 'Alanya', 'Demre', 'Döşemealtı', 'Elmalı', 'Finike', 'Gazipaşa', 'Gündoğmuş', 'İbradı', 'Kaş', 'Kemer', 'Kepez', 'Konyaaltı', 'Korkuteli', 'Kumluca', 'Manavgat', 'Muratpaşa', 'Serik'] },
  { plate: '08', name: 'Artvin', longitudeOffsetMin: -26, districts: ['Ardanuç', 'Arhavi', 'Borçka', 'Hopa', 'Kemalpaşa', 'Merkez', 'Murgul', 'Şavşat', 'Yusufeli'] },
  { plate: '09', name: 'Aydın', longitudeOffsetMin: 31, districts: ['Bozdoğan', 'Buharkent', 'Çine', 'Didim', 'Efeler', 'Germencik', 'İncirliova', 'Karacasu', 'Karpuzlu', 'Koçarlı', 'Köşk', 'Kuşadası', 'Kuyucak', 'Nazilli', 'Söke', 'Sultanhisar', 'Yenipazar'] },
  { plate: '10', name: 'Balıkesir', longitudeOffsetMin: 30, districts: ['Altıeylül', 'Ayvalık', 'Balya', 'Bandırma', 'Bigadiç', 'Burhaniye', 'Dursunbey', 'Edremit', 'Erdek', 'Gömeç', 'Gönen', 'Havran', 'İvrindi', 'Karesi', 'Kepsut', 'Manyas', 'Marmara', 'Savaştepe', 'Sındırgı', 'Susurluk'] },
  { plate: '11', name: 'Bilecik', longitudeOffsetMin: 22, districts: ['Bozüyük', 'Gölpazarı', 'İnhisar', 'Merkez', 'Osmaneli', 'Pazaryeri', 'Söğüt', 'Yenipazar'] },
  { plate: '12', name: 'Bingöl', longitudeOffsetMin: -20, districts: ['Adaklı', 'Genç', 'Karlıova', 'Kiğı', 'Merkez', 'Solhan', 'Yayladere', 'Yedisu'] },
  { plate: '13', name: 'Bitlis', longitudeOffsetMin: -27, districts: ['Adilcevaz', 'Ahlat', 'Güroymak', 'Hizan', 'Merkez', 'Mutki', 'Tatvan'] },
  { plate: '14', name: 'Bolu', longitudeOffsetMin: 15, districts: ['Dörtdivan', 'Gerede', 'Göynük', 'Kıbrıscık', 'Mengen', 'Merkez', 'Mudurnu', 'Seben', 'Yeniçağa'] },
  { plate: '15', name: 'Burdur', longitudeOffsetMin: 21, districts: ['Ağlasun', 'Altınyayla', 'Bucak', 'Çavdır', 'Çeltikçi', 'Gölhisar', 'Karamanlı', 'Kemer', 'Merkez', 'Tefenni', 'Yeşilova'] },
  { plate: '16', name: 'Bursa', longitudeOffsetMin: 25, districts: ['Büyükorhan', 'Gemlik', 'Gürsu', 'Harmancık', 'İnegöl', 'İznik', 'Karacabey', 'Keles', 'Kestel', 'Mudanya', 'Mustafakemalpaşa', 'Nilüfer', 'Orhaneli', 'Orhangazi', 'Osmangazi', 'Yenişehir', 'Yıldırım'] },
  { plate: '17', name: 'Çanakkale', longitudeOffsetMin: 36, districts: ['Ayvacık', 'Bayramiç', 'Biga', 'Bozcaada', 'Çan', 'Eceabat', 'Ezine', 'Gelibolu', 'Gökçeada', 'Lapseki', 'Merkez', 'Yenice'] },
  { plate: '18', name: 'Çankırı', longitudeOffsetMin: 8, districts: ['Atkaracalar', 'Bayramören', 'Çerkeş', 'Eldivan', 'Ilgaz', 'Kızılırmak', 'Korgun', 'Kurşunlu', 'Merkez', 'Orta', 'Şabanözü', 'Yapraklı'] },
  { plate: '19', name: 'Çorum', longitudeOffsetMin: 2, districts: ['Alaca', 'Bayat', 'Boğazkale', 'Dodurga', 'İskilip', 'Kargı', 'Laçin', 'Mecitözü', 'Merkez', 'Oğuzlar', 'Ortaköy', 'Osmancık', 'Sungurlu', 'Uğurludağ'] },
  { plate: '20', name: 'Denizli', longitudeOffsetMin: 25, districts: ['Acıpayam', 'Babadağ', 'Baklan', 'Bekilli', 'Beyağaç', 'Bozkurt', 'Buldan', 'Çal', 'Çameli', 'Çardak', 'Çivril', 'Güney', 'Honaz', 'Kale', 'Merkezefendi', 'Pamukkale', 'Sarayköy', 'Serinhisar', 'Tavas'] },
  { plate: '21', name: 'Diyarbakır', longitudeOffsetMin: -19, districts: ['Bağlar', 'Bismil', 'Çermik', 'Çınar', 'Çüngüş', 'Dicle', 'Eğil', 'Ergani', 'Hani', 'Hazro', 'Kayapınar', 'Kocaköy', 'Kulp', 'Lice', 'Silvan', 'Sur', 'Yenişehir'] },
  { plate: '22', name: 'Edirne', longitudeOffsetMin: 37, districts: ['Enez', 'Havsa', 'İpsala', 'Keşan', 'Lalapaşa', 'Meriç', 'Merkez', 'Süloğlu', 'Uzunköprü'] },
  { plate: '23', name: 'Elazığ', longitudeOffsetMin: -15, districts: ['Ağın', 'Alacakaya', 'Arıcak', 'Baskil', 'Karakoçan', 'Keban', 'Kovancılar', 'Maden', 'Merkez', 'Palu', 'Sivrice'] },
  { plate: '24', name: 'Erzincan', longitudeOffsetMin: -16, districts: ['Çayırlı', 'İliç', 'Kemah', 'Kemaliye', 'Merkez', 'Otlukbeli', 'Refahiye', 'Tercan', 'Üzümlü'] },
  { plate: '25', name: 'Erzurum', longitudeOffsetMin: -24, districts: ['Aşkale', 'Aziziye', 'Çat', 'Hınıs', 'Horasan', 'İspir', 'Karaçoban', 'Karayazı', 'Köprüköy', 'Narman', 'Oltu', 'Olur', 'Palandöken', 'Pasinler', 'Pazaryolu', 'Şenkaya', 'Tekman', 'Tortum', 'Uzundere', 'Yakutiye'] },
  { plate: '26', name: 'Eskişehir', longitudeOffsetMin: 20, districts: ['Alpu', 'Beylikova', 'Çifteler', 'Günyüzü', 'Han', 'İnönü', 'Mahmudiye', 'Mihalgazi', 'Mihalıççık', 'Odunpazarı', 'Sarıcakaya', 'Seyitgazi', 'Sivrihisar', 'Tepebaşı'] },
  { plate: '27', name: 'Gaziantep', longitudeOffsetMin: -8, districts: ['Araban', 'İslahiye', 'Karkamış', 'Nizip', 'Nurdağı', 'Oğuzeli', 'Şahinbey', 'Şehitkamil', 'Yavuzeli'] },
  { plate: '28', name: 'Giresun', longitudeOffsetMin: -12, districts: ['Alucra', 'Bulancak', 'Çamoluk', 'Çanakçı', 'Dereli', 'Doğankent', 'Espiye', 'Eynesil', 'Görele', 'Güce', 'Keşap', 'Merkez', 'Piraziz', 'Şebinkarahisar', 'Tirebolu', 'Yağlıdere'] },
  { plate: '29', name: 'Gümüşhane', longitudeOffsetMin: -16, districts: ['Kelkit', 'Köse', 'Kürtün', 'Merkez', 'Şiran', 'Torul'] },
  { plate: '30', name: 'Hakkâri', longitudeOffsetMin: -35, districts: ['Çukurca', 'Derecik', 'Merkez', 'Şemdinli', 'Yüksekova'] },
  { plate: '31', name: 'Hatay', longitudeOffsetMin: -4, districts: ['Altınözü', 'Antakya', 'Arsuz', 'Belen', 'Defne', 'Dörtyol', 'Erzin', 'Hassa', 'İskenderun', 'Kırıkhan', 'Kumlu', 'Payas', 'Reyhanlı', 'Samandağ', 'Yayladağı'] },
  { plate: '32', name: 'Isparta', longitudeOffsetMin: 20, districts: ['Aksu', 'Atabey', 'Eğirdir', 'Gelendost', 'Gönen', 'Keçiborlu', 'Merkez', 'Senirkent', 'Sütçüler', 'Şarkikaraağaç', 'Uluborlu', 'Yalvaç', 'Yenişarbademli'] },
  { plate: '33', name: 'Mersin', longitudeOffsetMin: 3, districts: ['Akdeniz', 'Anamur', 'Aydıncık', 'Bozyazı', 'Çamlıyayla', 'Erdemli', 'Gülnar', 'Mezitli', 'Mut', 'Silifke', 'Tarsus', 'Toroslar', 'Yenişehir'] },
  { plate: '34', name: 'İstanbul', longitudeOffsetMin: 26, districts: ['Adalar', 'Arnavutköy', 'Ataşehir', 'Avcılar', 'Bağcılar', 'Bahçelievler', 'Bakırköy', 'Başakşehir', 'Bayrampaşa', 'Beşiktaş', 'Beykoz', 'Beylikdüzü', 'Beyoğlu', 'Büyükçekmece', 'Çatalca', 'Çekmeköy', 'Esenler', 'Esenyurt', 'Eyüpsultan', 'Fatih', 'Gaziosmanpaşa', 'Güngören', 'Kadıköy', 'Kağıthane', 'Kartal', 'Küçükçekmece', 'Maltepe', 'Pendik', 'Sancaktepe', 'Sarıyer', 'Silivri', 'Sultanbeyli', 'Sultangazi', 'Şile', 'Şişli', 'Tuzla', 'Ümraniye', 'Üsküdar', 'Zeytinburnu'] },
  { plate: '35', name: 'İzmir', longitudeOffsetMin: 34, districts: ['Aliağa', 'Balçova', 'Bayındır', 'Bayraklı', 'Bergama', 'Beydağ', 'Bornova', 'Buca', 'Çeşme', 'Çiğli', 'Dikili', 'Foça', 'Gaziemir', 'Güzelbahçe', 'Karabağlar', 'Karaburun', 'Karşıyaka', 'Kemalpaşa', 'Kınık', 'Kiraz', 'Konak', 'Menderes', 'Menemen', 'Narlıdere', 'Ödemiş', 'Seferihisar', 'Selçuk', 'Tire', 'Torbalı', 'Urla'] },
  { plate: '36', name: 'Kars', longitudeOffsetMin: -31, districts: ['Akyaka', 'Arpaçay', 'Digor', 'Kağızman', 'Merkez', 'Sarıkamış', 'Selim', 'Susuz'] },
  { plate: '37', name: 'Kastamonu', longitudeOffsetMin: 7, districts: ['Abana', 'Ağlı', 'Araç', 'Azdavay', 'Bozkurt', 'Cide', 'Çatalzeytin', 'Daday', 'Devrekani', 'Doğanyurt', 'Hanönü', 'İhsangazi', 'İnebolu', 'Küre', 'Merkez', 'Pınarbaşı', 'Seydiler', 'Şenpazar', 'Taşköprü', 'Tosya'] },
  { plate: '38', name: 'Kayseri', longitudeOffsetMin: 0, districts: ['Akkışla', 'Bünyan', 'Develi (Şıhlı)', 'Felahiye', 'Hacılar', 'İncesu', 'Kocasinan', 'Melikgazi', 'Özvatan', 'Pınarbaşı', 'Sarıoğlan', 'Sarız', 'Talas', 'Tomarza', 'Yahyalı', 'Yeşilhisar'] },
  { plate: '39', name: 'Kırklareli', longitudeOffsetMin: 34, districts: ['Babaeski', 'Demirköy', 'Kofçaz', 'Lüleburgaz', 'Merkez', 'Pehlivanköy', 'Pınarhisar', 'Vize'] },
  { plate: '40', name: 'Kırşehir', longitudeOffsetMin: 5, districts: ['Akçakent', 'Akpınar', 'Boztepe', 'Çiçekdağı', 'Kaman', 'Merkez', 'Mucur'] },
  { plate: '41', name: 'Kocaeli', longitudeOffsetMin: 23, districts: ['Başiskele', 'Çayırova', 'Darıca', 'Derince', 'Dilovası', 'Gebze', 'Gölcük', 'İzmit', 'Kandıra', 'Karamürsel', 'Kartepe', 'Körfez'] },
  { plate: '42', name: 'Konya', longitudeOffsetMin: 12, districts: ['Ahırlı', 'Akören', 'Akşehir', 'Altınekin', 'Beyşehir', 'Bozkır', 'Cihanbeyli', 'Çeltik', 'Çumra', 'Derbent', 'Derebucak', 'Doğanhisar', 'Emirgazi', 'Ereğli', 'Güneysınır', 'Hadim', 'Halkapınar', 'Hüyük', 'Ilgın', 'Kadınhanı', 'Karapınar', 'Karatay', 'Kulu', 'Meram', 'Sarayönü', 'Selçuklu', 'Seydişehir', 'Taşkent', 'Tuzlukçu', 'Yalıhüyük', 'Yunak'] },
  { plate: '43', name: 'Kütahya', longitudeOffsetMin: 24, districts: ['Altıntaş', 'Aslanapa', 'Çavdarhisar', 'Domaniç', 'Dumlupınar', 'Emet', 'Gediz', 'Hisarcık', 'Merkez', 'Pazarlar', 'Simav', 'Şaphane', 'Tavşanlı'] },
  { plate: '44', name: 'Malatya', longitudeOffsetMin: -11, districts: ['Akçadağ', 'Arapgir', 'Arguvan', 'Battalgazi', 'Darende', 'Doğanşehir', 'Doğanyol', 'Hekimhan', 'Kale', 'Kuluncak', 'Pütürge', 'Yazıhan', 'Yeşilyurt'] },
  { plate: '45', name: 'Manisa', longitudeOffsetMin: 32, districts: ['Ahmetli', 'Akhisar', 'Alaşehir', 'Demirci', 'Gölmarmara', 'Gördes', 'Kırkağaç', 'Köprübaşı', 'Kula', 'Salihli', 'Sarıgöl', 'Saruhanlı', 'Selendi', 'Soma', 'Şehzadeler', 'Turgutlu', 'Yunusemre'] },
  { plate: '46', name: 'Kahramanmaraş', longitudeOffsetMin: -6, districts: ['Afşin', 'Andırın', 'Çağlayancerit', 'Dulkadiroğlu', 'Ekinözü', 'Elbistan', 'Göksun', 'Nurhak', 'Onikişubat', 'Pazarcık', 'Türkoğlu'] },
  { plate: '47', name: 'Mardin', longitudeOffsetMin: -21, districts: ['Artuklu', 'Dargeçit', 'Derik', 'Kızıltepe', 'Mazıdağı', 'Midyat', 'Nusaybin', 'Ömerli', 'Savur', 'Yeşilli'] },
  { plate: '48', name: 'Muğla', longitudeOffsetMin: 28, districts: ['Bodrum', 'Dalaman', 'Datça', 'Fethiye', 'Kavaklıdere', 'Köyceğiz', 'Marmaris', 'Menteşe', 'Milas', 'Ortaca', 'Seydikemer', 'Ula', 'Yatağan'] },
  { plate: '49', name: 'Muş', longitudeOffsetMin: -25, districts: ['Bulanık', 'Hasköy', 'Korkut', 'Malazgirt', 'Merkez', 'Varto'] },
  { plate: '50', name: 'Nevşehir', longitudeOffsetMin: 3, districts: ['Acıgöl', 'Avanos', 'Derinkuyu', 'Gülşehir', 'Hacıbektaş', 'Kozaklı', 'Merkez', 'Ürgüp'] },
  { plate: '51', name: 'Niğde', longitudeOffsetMin: 3, districts: ['Altunhisar', 'Bor', 'Çamardı', 'Çiftlik', 'Merkez', 'Ulukışla'] },
  { plate: '52', name: 'Ordu', longitudeOffsetMin: -9, districts: ['Akkuş', 'Altınordu', 'Aybastı', 'Çamaş', 'Çatalpınar', 'Çaybaşı', 'Fatsa', 'Gölköy', 'Gülyalı', 'Gürgentepe', 'İkizce', 'Kabadüz', 'Kabataş', 'Korgan', 'Kumru', 'Mesudiye', 'Perşembe', 'Ulubey', 'Ünye'] },
  { plate: '53', name: 'Rize', longitudeOffsetMin: -21, districts: ['Ardeşen', 'Çamlıhemşin', 'Çayeli', 'Derepazarı', 'Fındıklı', 'Güneysu', 'Hemşin', 'İkizdere', 'İyidere', 'Kalkandere', 'Merkez', 'Pazar'] },
  { plate: '54', name: 'Sakarya', longitudeOffsetMin: 21, districts: ['Adapazarı', 'Akyazı', 'Arifiye', 'Erenler', 'Ferizli', 'Geyve', 'Hendek', 'Karapürçek', 'Karasu', 'Kaynarca', 'Kocaali', 'Pamukova', 'Sapanca', 'Serdivan', 'Söğütlü', 'Taraklı'] },
  { plate: '55', name: 'Samsun', longitudeOffsetMin: -3, districts: ['19 Mayıs', 'Alaçam', 'Asarcık', 'Atakum', 'Ayvacık', 'Bafra', 'Canik', 'Çarşamba', 'Havza', 'İlkadım', 'Kavak', 'Ladik', 'Salıpazarı', 'Tekkeköy', 'Terme', 'Vezirköprü', 'Yakakent'] },
  { plate: '56', name: 'Siirt', longitudeOffsetMin: -26, districts: ['Baykan', 'Eruh', 'Kurtalan', 'Merkez', 'Pervari', 'Şirvan', 'Tillo'] },
  { plate: '57', name: 'Sinop', longitudeOffsetMin: 1, districts: ['Ayancık', 'Boyabat', 'Dikmen', 'Durağan', 'Erfelek', 'Gerze', 'Merkez', 'Saraydüzü', 'Türkeli'] },
  { plate: '58', name: 'Sivas', longitudeOffsetMin: -7, districts: ['Akıncılar', 'Altınyayla', 'Divriği', 'Doğanşar', 'Gemerek', 'Gölova', 'Gürün', 'Hafik', 'İmranlı', 'Kangal', 'Koyulhisar', 'Merkez', 'Suşehri', 'Şarkışla', 'Ulaş', 'Yıldızeli', 'Zara'] },
  { plate: '59', name: 'Tekirdağ', longitudeOffsetMin: 32, districts: ['Çerkezköy', 'Çorlu', 'Ergene', 'Hayrabolu', 'Kapaklı', 'Malkara', 'Marmaraereğlisi', 'Muratlı', 'Saray', 'Süleymanpaşa', 'Şarköy'] },
  { plate: '60', name: 'Tokat', longitudeOffsetMin: -4, districts: ['Almus', 'Artova', 'Başçiftlik', 'Erbaa', 'Merkez', 'Niksar', 'Pazar', 'Reşadiye', 'Sulusaray', 'Turhal', 'Yeşilyurt', 'Zile'] },
  { plate: '61', name: 'Trabzon', longitudeOffsetMin: -17, districts: ['Akçaabat', 'Araklı', 'Arsin', 'Beşikdüzü', 'Çarşıbaşı', 'Çaykara', 'Dernekpazarı', 'Düzköy', 'Hayrat', 'Köprübaşı', 'Maçka', 'Of', 'Ortahisar', 'Sürmene', 'Şalpazarı', 'Tonya', 'Vakfıkebir', 'Yomra'] },
  { plate: '62', name: 'Tunceli', longitudeOffsetMin: -16, districts: ['Çemişgezek', 'Hozat', 'Mazgirt', 'Merkez', 'Nazımiye', 'Ovacık', 'Pertek', 'Pülümür'] },
  { plate: '63', name: 'Şanlıurfa', longitudeOffsetMin: -13, districts: ['Akçakale', 'Birecik', 'Bozova', 'Ceylanpınar', 'Eyyübiye', 'Halfeti', 'Haliliye', 'Harran', 'Hilvan', 'Karaköprü', 'Siverek', 'Suruç', 'Viranşehir'] },
  { plate: '64', name: 'Uşak', longitudeOffsetMin: 26, districts: ['Banaz', 'Eşme', 'Karahallı', 'Merkez', 'Sivaslı', 'Ulubey'] },
  { plate: '65', name: 'Van', longitudeOffsetMin: -32, districts: ['Bahçesaray', 'Başkale', 'Çaldıran', 'Çatak', 'Edremit', 'Erciş', 'Gevaş', 'Gürpınar', 'İpekyolu', 'Muradiye', 'Özalp', 'Saray', 'Tuşba'] },
  { plate: '66', name: 'Yozgat', longitudeOffsetMin: 2, districts: ['Akdağmadeni', 'Aydıncık', 'Boğazlıyan', 'Çandır', 'Çayıralan', 'Çekerek', 'Kadışehri', 'Merkez', 'Saraykent', 'Sarıkaya', 'Sorgun', 'Şefaatli', 'Yenifakılı', 'Yerköy'] },
  { plate: '67', name: 'Zonguldak', longitudeOffsetMin: 16, districts: ['Alaplı', 'Çaycuma', 'Devrek', 'Ereğli', 'Gökçebey', 'Kilimli', 'Kozlu', 'Merkez'] },
  { plate: '68', name: 'Aksaray', longitudeOffsetMin: 5, districts: ['Ağaçören', 'Eskil', 'Gülağaç', 'Güzelyurt', 'Merkez', 'Ortaköy', 'Sarıyahşi', 'Sultanhanı'] },
  { plate: '69', name: 'Bayburt', longitudeOffsetMin: -19, districts: ['Aydıntepe', 'Demirözü', 'Merkez'] },
  { plate: '70', name: 'Karaman', longitudeOffsetMin: 9, districts: ['Ayrancı', 'Başyayla', 'Ermenek', 'Kazımkarabekir', 'Merkez', 'Sarıveliler'] },
  { plate: '71', name: 'Kırıkkale', longitudeOffsetMin: 8, districts: ['Bahşılı', 'Balışeyh', 'Çelebi', 'Delice', 'Karakeçili', 'Keskin', 'Merkez', 'Sulakyurt', 'Yahşihan'] },
  { plate: '72', name: 'Batman', longitudeOffsetMin: -23, districts: ['Beşiri', 'Gercüş', 'Hasankeyf', 'Kozluk', 'Merkez', 'Sason'] },
  { plate: '73', name: 'Şırnak', longitudeOffsetMin: -28, districts: ['Beytüşşebap', 'Cizre', 'Güçlükonak', 'İdil', 'Merkez', 'Silopi', 'Uludere'] },
  { plate: '74', name: 'Bartın', longitudeOffsetMin: 13, districts: ['Amasra', 'Kurucaşile', 'Merkez', 'Ulus'] },
  { plate: '75', name: 'Ardahan', longitudeOffsetMin: -30, districts: ['Çıldır', 'Damal', 'Göle', 'Hanak', 'Merkez', 'Posof'] },
  { plate: '76', name: 'Iğdır', longitudeOffsetMin: -35, districts: ['Aralık', 'Karakoyunlu', 'Merkez', 'Tuzluca'] },
  { plate: '77', name: 'Yalova', longitudeOffsetMin: 25, districts: ['Altınova', 'Armutlu', 'Çınarcık', 'Çiftlikköy', 'Merkez', 'Termal'] },
  { plate: '78', name: 'Karabük', longitudeOffsetMin: 12, districts: ['Eflani', 'Eskipazar', 'Merkez', 'Ovacık', 'Safranbolu', 'Yenice'] },
  { plate: '79', name: 'Kilis', longitudeOffsetMin: -7, districts: ['Elbeyli', 'Merkez', 'Musabeyli', 'Polateli'] },
  { plate: '80', name: 'Osmaniye', longitudeOffsetMin: -4, districts: ['Bahçe', 'Düziçi', 'Hasanbeyli', 'Kadirli', 'Merkez', 'Sumbas', 'Toprakkale'] },
  { plate: '81', name: 'Düzce', longitudeOffsetMin: 18, districts: ['Akçakoca', 'Cumayeri', 'Çilimli', 'Gölyaka', 'Gümüşova', 'Kaynaşlı', 'Merkez', 'Yığılca'] },
];

function shiftTime(hhmm: string, deltaMin: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = ((h * 60 + m + deltaMin) % 1440 + 1440) % 1440;
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function getPrayerTimesForLocation(
  provinceName: string,
  districtName: string,
  referenceDate: Date = new Date()
): PrayerTimeRow[] {
  const prov = TURKEY_PROVINCES.find((p) => p.name === provinceName) || TURKEY_PROVINCES[0];
  const districtIdx = Math.max(0, prov.districts.indexOf(districtName));
  const districtMicroOffset = (districtIdx % 5) - 2; // -2 to +2 min local variation
  const totalOffset = prov.longitudeOffsetMin + districtMicroOffset;

  const baseTimes: Omit<PrayerTimeRow, 'isNext'>[] = [
    { name: 'İmsak', time: '06:04' },
    { name: 'Güneş', time: '07:32' },
    { name: 'Öğle', time: '12:44' },
    { name: 'İkindi', time: '15:23' },
    { name: 'Akşam', time: '17:44' },
    { name: 'Yatsı', time: '19:07' },
  ];

  const shifted = baseTimes.map((row) => ({
    name: row.name,
    time: shiftTime(row.time, totalOffset),
  }));

  const nowMinutes = referenceDate.getHours() * 60 + referenceDate.getMinutes();
  let nextIdx = shifted.findIndex((row) => toMinutes(row.time) > nowMinutes);
  if (nextIdx === -1) {
    nextIdx = 0; // After Yatsı -> next prayer is tomorrow's İmsak
  }

  return shifted.map((row, idx) => ({
    ...row,
    isNext: idx === nextIdx,
  }));
}

export function getNextPrayerMeta(
  rows: PrayerTimeRow[],
  referenceDate: Date = new Date()
): {
  nextPrayer: PrayerTimeRow;
  remainingLabel: string;
  currentClockLabel: string;
} {
  const nextPrayer = rows.find((r) => r.isNext) || rows[0];
  const nowMinutes = referenceDate.getHours() * 60 + referenceDate.getMinutes();
  const targetMinutes = toMinutes(nextPrayer.time);
  const diff =
    targetMinutes > nowMinutes ? targetMinutes - nowMinutes : 1440 - nowMinutes + targetMinutes;
  const hrs = Math.floor(diff / 60);
  const mins = diff % 60;
  const remainingLabel = hrs > 0 ? `${hrs} sa ${mins} dk sonra` : `${mins} dk sonra`;
  const currentClockLabel = `${String(referenceDate.getHours()).padStart(2, '0')}:${String(
    referenceDate.getMinutes()
  ).padStart(2, '0')}`;

  return {
    nextPrayer,
    remainingLabel,
    currentClockLabel,
  };
}

const TURKISH_MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

export function formatTurkishTimestamp(date: Date = new Date()): string {
  const day = date.getDate();
  const month = TURKISH_MONTHS[date.getMonth()] || 'Kasım';
  const year = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year} · ${hh}:${mm}`;
}
