// Every store KaeYoung reads. Real shops only, never marketplaces (fakes are
// common in K-beauty). Each one is read through its public Shopify
// products.json, two at a time at most, about a request a second, and a store
// that keeps answering 403/429 is skipped for the run (never worked around).
// From the 2026-10-30 store probes (project files:
// next-niche/skincare-store-probe-round2-2026-10-30.md): the readable Shopify
// K-beauty shops whose barcodes we can read, one per stock (boniik.com.au is
// boniik.com, sentisenti.com is oo35mm.com, kiyoko.ca is kiyokobeauty.com).
// Left out: shops with no readable barcode (Mirai Skin, RoseRoseShop, Olive
// Kollection, Korean Beauty Australia, Lewkin, AmiGlow) and shops that charge
// CHF or DKK (Niasha, Derma Space).
import type { RegionCode } from "@/site";

export interface Store {
  id: string;
  name: string;
  region: RegionCode;
  /** https://host, no trailing slash */
  base: string;
  platform: "shopify";
  /** Sells more than K-beauty: only products of known Korean brands get a
   *  barcode lookup (the 880 barcode still decides). */
  mixed?: boolean;
  /** The brand's own store (official prices): compared like any store, and
   *  counted apart in the "brand stores vs K-beauty shops" post. */
  official?: boolean;
  /** Pays us a commission (shown as "Paid link"): the query parameter and the
   *  env var holding our code, set once the store's program accepts us. */
  affiliate?: { param: string; envVar: string };
  /** A K-pop album shop (the 2026-12-13 pivot): every barcoded listing it sells is filed under K-pop albums
   *  (`readTitle`'s album rules), and only K-pop products get a barcode lookup. */
  kpop?: boolean;
}

export const STORES: Store[] = [
  { id: "althea", name: "Althea", region: "US", base: "https://us.althea.kr", platform: "shopify" },
  { id: "bemusedkorea", name: "Be Mused Korea", region: "US", base: "https://bemusedkorea.com", platform: "shopify" },
  { id: "beautywithin", name: "Beauty Within", region: "US", base: "https://beautywithin.com", platform: "shopify", mixed: true },
  { id: "cupidrop", name: "Cupidrop", region: "US", base: "https://cupidrop.com", platform: "shopify" },
  { id: "dodoskin", name: "DODOSKIN", region: "US", base: "https://dodoskin.com", platform: "shopify", mixed: true },
  { id: "stylekorean", name: "Hola StyleKorean", region: "US", base: "https://holastylekorean.com", platform: "shopify" },
  { id: "moida", name: "MOIDA", region: "US", base: "https://bloomingkoco.com", platform: "shopify" },
  { id: "ohlolly", name: "Ohlolly", region: "US", base: "https://ohlolly.com", platform: "shopify" },
  // Suggested through the store form; probed 2026-11-18: Shopify, USD, 37 of 40 sampled variants carry a barcode, 52 Korean (880) codes.
  { id: "havencobeauty", name: "Haven Co. Beauty", region: "US", base: "https://havencobeauty.com", platform: "shopify", mixed: true },
  { id: "sentisenti", name: "Senti Senti", region: "US", base: "https://oo35mm.com", platform: "shopify" },
  { id: "sokoglam", name: "Soko Glam", region: "US", base: "https://sokoglam.com", platform: "shopify" },
  { id: "songofskin", name: "Song of Skin", region: "US", base: "https://songofskin.com", platform: "shopify" },
  { id: "wishtrend", name: "Wishtrend", region: "US", base: "https://wishtrend.com", platform: "shopify" },
  { id: "glamtouch", name: "Glam Touch", region: "UK", base: "https://glamtouch.co.uk", platform: "shopify" },
  { id: "justmylook", name: "Justmylook", region: "UK", base: "https://justmylook.com", platform: "shopify", mixed: true },
  { id: "pureseoul", name: "PureSeoul", region: "UK", base: "https://pureseoul.co.uk", platform: "shopify" },
  { id: "skincupid", name: "Skin Cupid", region: "UK", base: "https://skincupid.co.uk", platform: "shopify" },
  { id: "skin2seoul", name: "Skin2Seoul", region: "UK", base: "https://skin2seoul.co.uk", platform: "shopify" },
  { id: "innerbeauty", name: "Inner Beauty", region: "CA", base: "https://kbeautycanada.com", platform: "shopify" },
  { id: "kbeautyoutlet", name: "K-Beauty Outlet", region: "CA", base: "https://kbeautyoutlet.ca", platform: "shopify" },
  { id: "kiokii", name: "Kiokii", region: "CA", base: "https://kiokii.com", platform: "shopify" },
  { id: "kiyoko", name: "Kiyoko Beauty", region: "CA", base: "https://kiyokobeauty.com", platform: "shopify" },
  { id: "koreanskincare-ca", name: "Korean Skincare Canada", region: "CA", base: "https://koreanskincare.ca", platform: "shopify" },
  { id: "lakinza", name: "Lakinza", region: "CA", base: "https://lakinza.ca", platform: "shopify" },
  { id: "lamour", name: "LAMOUR Beauty", region: "CA", base: "https://lamourlife.com", platform: "shopify", mixed: true },
  { id: "moonmoon", name: "Moonmoon Cosmetics", region: "CA", base: "https://moonmooncosmetics.ca", platform: "shopify" },
  { id: "onesplus", name: "Ones+", region: "CA", base: "https://onesplus.ca", platform: "shopify", mixed: true },
  { id: "oomomo", name: "Oomomo", region: "CA", base: "https://oomomostore.com", platform: "shopify", mixed: true },
  { id: "sukoshi", name: "Sukoshi Mart", region: "CA", base: "https://sukoshimart.com", platform: "shopify", mixed: true },
  { id: "thekshop", name: "The K Shop", region: "CA", base: "https://thekshop.ca", platform: "shopify" },
  { id: "uniquebunny", name: "Unique Bunny", region: "CA", base: "https://uniquebunny.com", platform: "shopify", mixed: true },
  { id: "boniik", name: "BONIIK", region: "AU", base: "https://boniik.com", platform: "shopify" },
  { id: "heartdrops", name: "Heartdrops", region: "AU", base: "https://heartdrops.com.au", platform: "shopify" },
  { id: "kanvas", name: "Kanvas Beauty", region: "AU", base: "https://kanvasbeauty.com.au", platform: "shopify" },
  { id: "lila", name: "Lila Beauty", region: "AU", base: "https://lilabeauty.com.au", platform: "shopify" },
  { id: "makeup2beauty", name: "Makeup2Beauty", region: "AU", base: "https://makeup2beauty.com.au", platform: "shopify" },
  { id: "nudieglow", name: "Nudie Glow", region: "AU", base: "https://nudieglow.com", platform: "shopify" },
  { id: "wcosmetics", name: "W Cosmetics", region: "AU", base: "https://wcosmetics.com.au", platform: "shopify", mixed: true },
  { id: "hikoco", name: "HIKOCO", region: "NZ", base: "https://hikoco.co.nz", platform: "shopify" },
  { id: "cosmeticstore-nz", name: "The Cosmetic Store", region: "NZ", base: "https://thecosmeticstore.co.nz", platform: "shopify", mixed: true },
  { id: "boozyshop", name: "Boozyshop", region: "EU", base: "https://boozyshop.com", platform: "shopify", mixed: true },
  { id: "glowstation", name: "GlowStation", region: "EU", base: "https://glowstation.com", platform: "shopify" },
  { id: "korean-skincare-nl", name: "Korean-Skincare.nl", region: "EU", base: "https://korean-skincare.nl", platform: "shopify" },
  { id: "lovemycosmetic", name: "LoveMyCosmetic", region: "EU", base: "https://lovemycosmetic.de", platform: "shopify" },
  { id: "mimomimo", name: "Mimo Mimo", region: "EU", base: "https://mimo-mimo.com", platform: "shopify" },
  { id: "yeppo", name: "Yeppo&Soonsoo", region: "EU", base: "https://yeppo.fi", platform: "shopify" },
  // 2026-10-30 rounds 3-4 (project files next-niche/skincare-store-probe-round3*, round4-partial*): brands' own
  // US shops (official prices) and web-searched K-beauty shops with readable 880 barcodes.
  { id: "anua", name: "Anua US", region: "US", base: "https://anua.us", platform: "shopify", official: true },
  { id: "axisy", name: "AXIS-Y", region: "US", base: "https://axis-y.com", platform: "shopify", official: true },
  { id: "beautyofjoseon", name: "Beauty of Joseon", region: "US", base: "https://beautyofjoseon.com", platform: "shopify", official: true },
  { id: "celimax", name: "celimax US", region: "US", base: "https://celimax.us", platform: "shopify", official: true },
  { id: "cosrx", name: "COSRX Official", region: "US", base: "https://cosrx.com", platform: "shopify", official: true },
  { id: "fwee", name: "fwee US", region: "US", base: "https://fwee.us", platform: "shopify", official: true },
  { id: "heimish", name: "heimish US", region: "US", base: "https://heimish.us", platform: "shopify", official: true },
  { id: "jumiso", name: "Jumiso USA", region: "US", base: "https://jumiso.us", platform: "shopify", official: true },
  { id: "klairs", name: "Dear, Klairs", region: "US", base: "https://klairs.com", platform: "shopify", official: true },
  { id: "koreanbeauty", name: "Korean Beauty Canada", region: "CA", base: "https://koreanbeauty.ca", platform: "shopify" },
  { id: "koreanskincareuk", name: "Korean Skincare UK", region: "UK", base: "https://koreanskincare.co.uk", platform: "shopify", mixed: true },
  { id: "manyo", name: "manyo US", region: "US", base: "https://manyo.us", platform: "shopify", official: true },
  { id: "mixsoon", name: "mixsoon", region: "US", base: "https://mixsoon.us", platform: "shopify", official: true },
  { id: "neogenlab", name: "NEOGENLAB US", region: "US", base: "https://neogenlab.us", platform: "shopify", official: true },
  { id: "rovectin", name: "Rovectin", region: "US", base: "https://rovectin.com", platform: "shopify", official: true },
  { id: "skin1004", name: "SKIN1004", region: "US", base: "https://skin1004.com", platform: "shopify", official: true },
  { id: "tirtir", name: "TIRTIR Official", region: "US", base: "https://tirtir.us", platform: "shopify", official: true },
  { id: "tocobo", name: "TOCOBO US", region: "US", base: "https://tocobo.us", platform: "shopify", official: true },
  { id: "tonymoly", name: "TONYMOLY USA", region: "US", base: "https://tonymoly.us", platform: "shopify", official: true },
  { id: "torriden", name: "Torriden", region: "US", base: "https://torriden.us", platform: "shopify", official: true },
  { id: "aurak", name: "AuraK K Beauty", region: "UK", base: "https://aurak.co.uk", platform: "shopify" },
  { id: "beyondrx", name: "beyondRx", region: "CA", base: "https://beyondrx.ca", platform: "shopify", mixed: true },
  { id: "cosmadic", name: "Cosmadic", region: "EU", base: "https://cosmadic.de", platform: "shopify" },
  { id: "deiji", name: "Deiji", region: "NZ", base: "https://deiji.co.nz", platform: "shopify", mixed: true },
  { id: "dramabeauty", name: "Drama Beauty", region: "US", base: "https://dramabeauty.com", platform: "shopify", mixed: true },
  { id: "glowiss", name: "Glowiss", region: "US", base: "https://glowiss.com", platform: "shopify", mixed: true },
  { id: "helloseoul", name: "Hello Seoul", region: "UK", base: "https://helloseoul.co.uk", platform: "shopify", mixed: true },
  { id: "holyskin", name: "Holy Skin", region: "EU", base: "https://holyskin.fr", platform: "shopify" },
  { id: "itsglowy", name: "itsglowy", region: "EU", base: "https://itsglowy.de", platform: "shopify" },
  { id: "jessicanailsupply", name: "Jessica Nail & Beauty Supply", region: "CA", base: "https://jessicanailsupply.ca", platform: "shopify", mixed: true },
  { id: "kbeautyave", name: "K-BEAUTY AVE", region: "US", base: "https://kbeautyave.com", platform: "shopify" },
  { id: "kbeautyshop", name: "KBeauty NZ", region: "NZ", base: "https://kbeautyshop.co.nz", platform: "shopify" },
  { id: "korean", name: "Korean.lt", region: "EU", base: "https://korean.lt", platform: "shopify" },
  { id: "koreancare", name: "Koreancare", region: "EU", base: "https://koreancare.net", platform: "shopify", mixed: true },
  { id: "kosbeauty", name: "KosBeauty", region: "US", base: "https://kosbeauty.com", platform: "shopify" },
  { id: "kosmosbeauty", name: "Kosmos Beauty Lab", region: "EU", base: "https://kosmosbeauty.com", platform: "shopify", mixed: true },
  { id: "kskinaura", name: "K Skin Aura", region: "UK", base: "https://kskinaura.co.uk", platform: "shopify" },
  { id: "mcgorisks", name: "McGorisks Health & Beauty", region: "EU", base: "https://mcgorisks.ie", platform: "shopify", mixed: true },
  { id: "pasteurpharmacy", name: "Pasteur Pharmacy", region: "US", base: "https://pasteurpharmacy.com", platform: "shopify", mixed: true },
  { id: "purida", name: "Purida", region: "EU", base: "https://purida.de", platform: "shopify" },
  { id: "sk1ntro", name: "Sk1ntro", region: "CA", base: "https://sk1ntro.com", platform: "shopify", mixed: true },
  { id: "skinorea", name: "SKINOREA", region: "EU", base: "https://skinorea.com", platform: "shopify" },
  { id: "skinshop", name: "SkinShop", region: "EU", base: "https://skinshop.ie", platform: "shopify", mixed: true },
  { id: "usinnisfree", name: "innisfree US", region: "US", base: "https://us.innisfree.com", platform: "shopify", official: true },
  // Store probe round 4b (2026-10-30): readable 880 barcodes, region currency; mirrors and twins of listed shops left out.
  { id: "aiyabeauty", name: "Aiya Beauty Care", region: "EU", base: "https://aiyabeauty.shop", platform: "shopify", mixed: true },
  { id: "aurynskin", name: "Auryn Skin", region: "EU", base: "https://aurynskin.com", platform: "shopify", mixed: true },
  { id: "baqueen", name: "Baqueen Beauty Shop", region: "EU", base: "https://baqueen.it", platform: "shopify", mixed: true },
  { id: "beautyaffairs", name: "Beauty Affairs", region: "AU", base: "https://beautyaffairs.co.nz", platform: "shopify", mixed: true },
  { id: "beautyandseoul", name: "Beauty & Seoul", region: "UK", base: "https://beautyandseoul.co.uk", platform: "shopify" },
  { id: "beautydiary", name: "Beauty Diary", region: "AU", base: "https://beautydiary.com.au", platform: "shopify", mixed: true },
  { id: "bellubeauty", name: "BelluBeauty", region: "UK", base: "https://bellubeauty.co.uk", platform: "shopify" },
  { id: "belvera", name: "Belvera", region: "UK", base: "https://belvera.co.uk", platform: "shopify", mixed: true },
  { id: "cloud10beauty", name: "Cloud 10 Beauty", region: "EU", base: "https://cloud10beauty.com", platform: "shopify", mixed: true },
  { id: "cosmehut", name: "Cosme Hut", region: "AU", base: "https://cosmehut.com.au", platform: "shopify", mixed: true },
  { id: "cosmeticsonline", name: "Cosmetics Online", region: "AU", base: "https://cosmeticsonline.net.au", platform: "shopify", mixed: true },
  { id: "elikoglow", name: "ELIKO GLOW", region: "CA", base: "https://elikoglow.ca", platform: "shopify" },
  { id: "eyurs", name: "EYURS", region: "US", base: "https://eyurs.com", platform: "shopify" },
  { id: "glassskinrituals", name: "Glass Skin Rituals", region: "AU", base: "https://glassskinrituals.com.au", platform: "shopify" },
  { id: "happyandpretty", name: "Happy & Pretty", region: "EU", base: "https://happyandpretty.de", platform: "shopify" },
  { id: "haruharuusa", name: "haruharu US", region: "US", base: "https://haruharuusa.com", platform: "shopify", official: true },
  { id: "inishpharmacy", name: "Inish Pharmacy", region: "EU", base: "https://inishpharmacy.com", platform: "shopify", mixed: true },
  { id: "irelkglow", name: "IrelKGlow", region: "UK", base: "https://irelkglow.co.uk", platform: "shopify" },
  { id: "jejuskin", name: "Jejuskin", region: "EU", base: "https://jejuskin.fr", platform: "shopify" },
  { id: "k-beauty4you", name: "K-Beauty4You", region: "EU", base: "https://k-beauty4you.de", platform: "shopify" },
  { id: "kbeauty-cosmetics", name: "K Beauty Cosmetics", region: "EU", base: "https://kbeauty-cosmetics.com", platform: "shopify", mixed: true },
  { id: "kbeauty", name: "Kbeauty Canada", region: "CA", base: "https://kbeauty.ca", platform: "shopify" },
  { id: "kbeauty-us", name: "Kbeauty Sale", region: "US", base: "https://kbeauty.sale", platform: "shopify", mixed: true },
  { id: "kbeautyoutletusa", name: "K-Beauty Outlet USA", region: "US", base: "https://kbeautyoutletusa.com", platform: "shopify" },
  { id: "kbeautystore", name: "K-Beauty Store", region: "EU", base: "https://kbeautystore.com", platform: "shopify", mixed: true },
  { id: "kbeautyworld", name: "K Beauty World", region: "EU", base: "https://kbeautyworld.com", platform: "shopify" },
  { id: "kiyobeauty", name: "Kiyo Beauty", region: "UK", base: "https://kiyobeauty.com", platform: "shopify", mixed: true },
  { id: "kosmobox", name: "Kosmobox", region: "UK", base: "https://kosmobox.co.uk", platform: "shopify" },
  { id: "lacosmetique", name: "La Cosmetique", region: "AU", base: "https://lacosmetique.com.au", platform: "shopify", mixed: true },
  { id: "misshaus", name: "MISSHA US", region: "US", base: "https://misshaus.com", platform: "shopify", official: true },
  { id: "momokocosmetic", name: "Momoko Cosmetics", region: "AU", base: "https://momokocosmetic.com.au", platform: "shopify", mixed: true },
  { id: "moona", name: "Moona Store", region: "NZ", base: "https://moona.store", platform: "shopify", mixed: true },
  { id: "myqt", name: "MYQT", region: "AU", base: "https://myqt.com.au", platform: "shopify", mixed: true },
  { id: "reiwatakiya", name: "Reiwatakiya", region: "UK", base: "https://reiwatakiya.co.uk", platform: "shopify", mixed: true },
  { id: "rossi", name: "Rossi", region: "EU", base: "https://rossi.lv", platform: "shopify" },
  { id: "ry", name: "RY", region: "AU", base: "https://ry.com.au", platform: "shopify", mixed: true },
  { id: "saranghae", name: "Saranghae", region: "EU", base: "https://saranghae.es", platform: "shopify" },
  { id: "shoppalacebeauty", name: "Palace Beauty Galleria", region: "US", base: "https://shoppalacebeauty.com", platform: "shopify", mixed: true },
  { id: "skindays", name: "Skindays", region: "UK", base: "https://skindays.com", platform: "shopify", mixed: true },
  { id: "thekbeautyedit", name: "The K Beauty Edit", region: "UK", base: "https://thekbeautyedit.co.uk", platform: "shopify" },
  { id: "toktokbeauty", name: "TokTok Beauty", region: "US", base: "https://toktokbeauty.com", platform: "shopify", mixed: true },
  { id: "umall", name: "Umall", region: "AU", base: "https://umall.com.au", platform: "shopify", mixed: true },
  { id: "laneige", name: "LANEIGE US", region: "US", base: "https://us.laneige.com", platform: "shopify", official: true },
  { id: "sulwhasoo", name: "Sulwhasoo US", region: "US", base: "https://us.sulwhasoo.com", platform: "shopify", official: true },
  { id: "velvetvanity", name: "Velvet Vanity", region: "CA", base: "https://velvetvanity.ca", platform: "shopify" },
  { id: "yok-beauty", name: "Yo K-Beauty", region: "UK", base: "https://yok-beauty.com", platform: "shopify" },
  { id: "yukiobeauty", name: "Yukio Beauty", region: "US", base: "https://yukiobeauty.com", platform: "shopify", mixed: true },
  // Round 5 (2026-11-04, probe/summary.md): the big-store gap research, every region. Readable barcodes in the
  // sample (or EAN-13 SKUs); mirrors dropped (pharmatoul.com = esmea.ca; koreanskincare.com = korean-skincare.nl; koreanbeauty.es = koreanbeauty.nl charge SEK).
  { id: "mikaelabeauty", name: "Mikaela Beauty", region: "CA", base: "https://mikaela-beauty.com", platform: "shopify" },
  { id: "vglebeauty", name: "VGLE Beauty", region: "CA", base: "https://vglebeauty.com", platform: "shopify" },
  { id: "esmea", name: "Pharmatoul", region: "CA", base: "https://esmea.ca", platform: "shopify" },
  { id: "ladybonita", name: "Lady Bonita", region: "NZ", base: "https://ladybonita.co.nz", platform: "shopify" },
  { id: "7hada", name: "7HADA", region: "NZ", base: "https://7hada.co.nz", platform: "shopify" },
  { id: "pboo", name: "P.boo", region: "NZ", base: "https://pboo.co.nz", platform: "shopify" },
  { id: "aubeautybazaar", name: "AU Beauty Bazaar", region: "AU", base: "https://aubeautybazaar.com", platform: "shopify" },
  { id: "sulskin", name: "SUL Skin", region: "AU", base: "https://sulskin.com", platform: "shopify" },
  { id: "bloomandshine", name: "Bloom & Shine Korean Skincare", region: "EU", base: "https://bloom-and-shine.de", platform: "shopify" },
  { id: "joobeauty", name: "Joo Beauty", region: "EU", base: "https://joobeauty.fr", platform: "shopify" },
  { id: "planetskin", name: "Planet Skin", region: "EU", base: "https://planet-skin.com", platform: "shopify" },
  { id: "mykare", name: "My-Kare", region: "EU", base: "https://my-kare.com", platform: "shopify" },
  { id: "keeobeauty", name: "Keeo Beauty", region: "EU", base: "https://keeobeauty.fr", platform: "shopify" },
  { id: "minkibeauty", name: "Minki Beauty", region: "EU", base: "https://minkibeauty.es", platform: "shopify" },
  { id: "skincation", name: "Skincation", region: "EU", base: "https://skincation.com", platform: "shopify" },
  { id: "kbeautystudio", name: "K-Beauty Studio", region: "EU", base: "https://k-beautystudio.com", platform: "shopify" },
  { id: "ciamane", name: "Ciamane", region: "EU", base: "https://ciamane.com", platform: "shopify" },
  { id: "moidauk", name: "Moida K-Beauty", region: "UK", base: "https://moida.co.uk", platform: "shopify" },
  { id: "refreshskincare", name: "Refresh Skincare", region: "UK", base: "https://refreshskincare.co.uk", platform: "shopify" },
  { id: "atelierdeglow", name: "Atelier De Glow", region: "UK", base: "https://atelierdeglow.com", platform: "shopify" },
  { id: "likeskincare", name: "Likeskin", region: "UK", base: "https://likeskincare.com", platform: "shopify" },
  // Probe round 6 (2026-11-18): New Zealand chemists read in full (Life Pharmacy and Unichem are one stock, so one).
  { id: "bargainchemist", name: "Bargain Chemist", region: "NZ", base: "https://bargainchemist.co.nz", platform: "shopify", mixed: true },
  { id: "lifepharmacy", name: "Life Pharmacy", region: "NZ", base: "https://lifepharmacy.co.nz", platform: "shopify", mixed: true },
  // K-pop album shops (owner, 2026-12-13: pivot KaeYoung to K-pop albums; DECISIONS.md 2026-12-13).
  // Full barcode read: 3,105 US album barcodes at 2+ shops. broadcastfantasia.com is left out (it shares 1,044 SKU
  // EANs with Amuse Ground: one stock). kpopamericaonline/kpopusaonline, sokollab, kyyo and lilakshop show no barcodes.
  { id: "choicemusicla", name: "Choice Music LA", region: "US", base: "https://choicemusicla.com", platform: "shopify", kpop: true },
  { id: "musicplaza", name: "Music Plaza", region: "US", base: "https://musicplaza.com", platform: "shopify", kpop: true },
  { id: "kpopmerch", name: "Kpop Merch", region: "US", base: "https://kpopmerch.com", platform: "shopify", kpop: true },
  { id: "kpopexchange", name: "Kpop Exchange", region: "US", base: "https://kpop.exchange", platform: "shopify", kpop: true },
  { id: "kplaceshop", name: "K-Place", region: "US", base: "https://kplaceshop.com", platform: "shopify", kpop: true },
  { id: "withmuu", name: "Withmuu", region: "US", base: "https://withmuu-us.com", platform: "shopify", kpop: true },
  { id: "cokodive", name: "Cokodive", region: "US", base: "https://cokodive.com", platform: "shopify", kpop: true },
  { id: "culturekorean", name: "Culture Korean", region: "US", base: "https://culture-korean.com", platform: "shopify", kpop: true },
  { id: "lightupk", name: "Light Up K", region: "CA", base: "https://lightupk.com", platform: "shopify", kpop: true },
  { id: "ktowns", name: "K-Towns", region: "CA", base: "https://ktowns.ca", platform: "shopify", kpop: true },
  { id: "amuseground", name: "Amuse Ground", region: "CA", base: "https://amuseground.com", platform: "shopify", kpop: true },
  { id: "kpoptime", name: "Kpop Time", region: "AU", base: "https://kpoptime.com.au", platform: "shopify", kpop: true },
  { id: "nolae", name: "Nolae", region: "EU", base: "https://nolae.eu", platform: "shopify", kpop: true },
  { id: "tokkipop", name: "Tokkipop", region: "UK", base: "https://tokkipop.com", platform: "shopify", kpop: true },
];

export const STORE_BY_ID: Record<string, Store> = Object.fromEntries(STORES.map((s) => [s.id, s]));
