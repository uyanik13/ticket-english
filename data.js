/* ---------- Veri: kelime listeleri (en, tr, tr-belirtme hali) ---------- */
const N=[["report","rapor","raporu"],["request","istek","isteği"],["file","dosya","dosyayı"],["message","mesaj","mesajı"],["record","kayıt","kaydı"],["profile","profil","profili"],["email","e-posta","e-postayı"],["setting","ayar","ayarı"],["table","tablo","tabloyu"],["account","hesap","hesabı"],["password","şifre","şifreyi"],["invoice","fatura","faturayı"],["order","sipariş","siparişi"],["schedule","program","programı"],["contract","sözleşme","sözleşmeyi"],["policy","politika","politikayı"],["log","günlük","günlüğü"],["backup","yedek","yedeği"],["form","form","formu"],["page","sayfa","sayfayı"],["code","kod","kodu"],["server","sunucu","sunucuyu"],["database","veritabanı","veritabanını"],["plan","plan","planı"],["document","belge","belgeyi"],["feature","özellik","özelliği"],["ticket","talep","talebi"],["budget","bütçe","bütçeyi"],["customer","müşteri","müşteriyi"],["campaign","kampanya","kampanyayı"]];
// [en, geçmiş ortaç, mastar, biz-şimdiki, rica emri, edilgen geçmiş, edilgen -meli, edilgen -memeli, -memek, edilgen -medikçe]
const V=[["check","checked","kontrol etmek","kontrol ediyoruz","kontrol edin","kontrol edildi","kontrol edilmelidir","kontrol edilmemelidir","kontrol etmemek","kontrol edilmedikçe"],
["test","tested","test etmek","test ediyoruz","test edin","test edildi","test edilmelidir","test edilmemelidir","test etmemek","test edilmedikçe"],
["review","reviewed","incelemek","inceliyoruz","inceleyin","incelendi","incelenmelidir","incelenmemelidir","incelememek","incelenmedikçe"],
["update","updated","güncellemek","güncelliyoruz","güncelleyin","güncellendi","güncellenmelidir","güncellenmemelidir","güncellememek","güncellenmedikçe"],
["fix","fixed","düzeltmek","düzeltiyoruz","düzeltin","düzeltildi","düzeltilmelidir","düzeltilmemelidir","düzeltmemek","düzeltilmedikçe"],
["delete","deleted","silmek","siliyoruz","silin","silindi","silinmelidir","silinmemelidir","silmemek","silinmedikçe"],
["send","sent","göndermek","gönderiyoruz","gönderin","gönderildi","gönderilmelidir","gönderilmemelidir","göndermemek","gönderilmedikçe"],
["open","opened","açmak","açıyoruz","açın","açıldı","açılmalıdır","açılmamalıdır","açmamak","açılmadıkça"],
["create","created","oluşturmak","oluşturuyoruz","oluşturun","oluşturuldu","oluşturulmalıdır","oluşturulmamalıdır","oluşturmamak","oluşturulmadıkça"],
["approve","approved","onaylamak","onaylıyoruz","onaylayın","onaylandı","onaylanmalıdır","onaylanmamalıdır","onaylamamak","onaylanmadıkça"],
["export","exported","dışa aktarmak","dışa aktarıyoruz","dışa aktarın","dışa aktarıldı","dışa aktarılmalıdır","dışa aktarılmamalıdır","dışa aktarmamak","dışa aktarılmadıkça"],
["restore","restored","geri yüklemek","geri yüklüyoruz","geri yükleyin","geri yüklendi","geri yüklenmelidir","geri yüklenmemelidir","geri yüklememek","geri yüklenmedikçe"]];
const A=[["ready","hazır"],["slow","yavaş"],["new","yeni"],["old","eski"],["safe","güvenli"],["wrong","yanlış"],["clear","net"],["important","önemli"],["incomplete","eksik"],["unavailable","ulaşılamaz"],["valid","geçerli"],["invalid","geçersiz"]];
const T=[["before the release","yayından önce"],["after the deployment","dağıtımdan sonra"],["during the migration","geçiş sırasında"],["before the meeting","toplantıdan önce"],["after the review","incelemeden sonra"],["before the audit","denetimden önce"],["during the testing phase","test aşamasında"],["after the incident","olaydan sonra"]];
const D=["today|bugün","tomorrow|yarın","again|tekrar","carefully|dikkatlice","immediately|hemen"];
const pick=a=>a[Math.random()*a.length|0];
const two=a=>{const x=pick(a);let y;do{y=pick(a)}while(y===x);return[x,y]};
const cap=s=>s[0].toUpperCase()+s.slice(1);

/* ---------- Şablonlar: [seviye, üretici] -> [İngilizce, Türkçe] ---------- */
const TPL=[
// B1
["B1",()=>{const n=pick(N),a=pick(A);return[`The ${n[0]} is ${a[0]}.`,`${cap(n[1])} ${a[1]}.`]}],
["B1",()=>{const n=pick(N),v=pick(V),d=pick(D).split("|");return[`We ${v[0]} the ${n[0]} ${d[0]}.`,`${cap(d[1])} ${n[2]} ${v[3]}.`]}],
["B1",()=>{const n=pick(N),v=pick(V);return[`Please ${v[0]} the ${n[0]}.`,`Lütfen ${n[2]} ${v[4]}.`]}],
["B1",()=>{const n=pick(N),v=pick(V);return[`The ${n[0]} was ${v[1]} yesterday.`,`${cap(n[1])} dün ${v[5]}.`]}],
["B1",()=>{const n=pick(N),a=pick(A);return[`I think the ${n[0]} is not ${a[0]}.`,`Bence ${n[1]} ${a[1]} değil.`]}],
// B2
["B2",()=>{const n=pick(N),v=pick(V),t=pick(T);return[`The ${n[0]} must be ${v[1]} ${t[0]}.`,`${cap(t[1])} ${n[1]} ${v[6]}.`]}],
["B2",()=>{const n=pick(N),v=pick(V),a=pick(A);return[`Although the ${n[0]} is ${a[0]}, it must be ${v[1]}.`,`${cap(n[1])} ${a[1]} olsa da ${v[6]}.`]}],
["B2",()=>{const [n,m]=two(N),v=pick(V);return[`The ${n[0]} should not be ${v[1]} without the ${m[0]}.`,`${cap(n[1])} ${m[1]} olmadan ${v[7]}.`]}],
["B2",()=>{const [n,m]=two(N),v=pick(V);return[`We need to ${v[0]} the ${n[0]} so that the ${m[0]} stays safe.`,`${cap(m[1])} güvende kalsın diye ${n[2]} ${v[2]} gerekiyor.`]}],
// C1
["C1",()=>{const [n,m]=two(N),v=pick(V),w=pick(V);return[`The ${n[0]} was ${v[1]}, and the ${m[0]} was ${w[1]} as well.`,`${cap(n[1])} ${v[5]}, ${m[1]} de ${w[5]}.`]}],
["C1",()=>{const [n,m]=two(N),v=pick(V),a=pick(A);return[`Unless the ${n[0]} is ${v[1]}, the ${m[0]} will remain ${a[0]}.`,`${cap(n[1])} ${v[9]}, ${m[1]} ${a[1]} kalacaktır.`]}],
["C1",()=>{const [n,m]=two(N),v=pick(V);return[`Failing to ${v[0]} the ${n[0]} may delay the ${m[0]}.`,`${cap(n[2])} ${v[8]} ${m[2]} geciktirebilir.`]}],
["C1",()=>{const [n,m]=two(N),v=pick(V);return[`The ${n[0]} was ${v[1]}, so the ${m[0]} can be released safely.`,`${cap(n[1])} ${v[5]}, bu yüzden ${m[1]} güvenle yayınlanabilir.`]}]
];
// Elle yazılmış genel iş / yazılım cümleleri
const HAND=[
["B1","The meeting starts at ten in the morning.","Toplantı sabah onda başlıyor."],
["B1","Can you send me the latest version of the file?","Bana dosyanın son sürümünü gönderebilir misin?"],
["B1","I will finish this task before lunch.","Bu görevi öğle yemeğinden önce bitireceğim."],
["B1","The new feature works on all devices.","Yeni özellik tüm cihazlarda çalışıyor."],
["B1","Please let me know if you have any questions.","Herhangi bir sorunuz olursa lütfen bana haber verin."],
["B1","Our team fixed three bugs this week.","Ekibimiz bu hafta üç hata düzeltti."],
["B2","We should test the app on older phones before the release.","Yayından önce uygulamayı eski telefonlarda test etmeliyiz."],
["B2","The page loads slowly because the images are too large.","Görseller çok büyük olduğu için sayfa yavaş yükleniyor."],
["B2","If the build fails again, we will roll back the last change.","Derleme tekrar başarısız olursa son değişikliği geri alacağız."],
["B2","I have been working on this issue since Monday.","Pazartesiden beri bu sorun üzerinde çalışıyorum."],
["B2","Could you review my code when you have time?","Vaktin olduğunda kodumu inceleyebilir misin?"],
["B2","The deadline was moved to next Friday.","Son tarih gelecek cumaya ertelendi."],
["C1","Had we written more tests, this bug would have been caught earlier.","Daha fazla test yazmış olsaydık, bu hata daha erken yakalanırdı."],
["C1","The issue turned out to be caused by an outdated cache.","Sorunun eski bir önbellekten kaynaklandığı ortaya çıktı."],
["C1","Despite the tight schedule, the team delivered every planned feature.","Sıkı takvime rağmen ekip planlanan her özelliği teslim etti."],
["C1","Not only did the update improve speed, but it also reduced costs.","Güncelleme sadece hızı artırmakla kalmadı, maliyetleri de düşürdü."],
["C1","We need to weigh the benefits against the risks before deciding.","Karar vermeden önce faydaları risklerle tartmamız gerekiyor."],
["C1","Whichever option we choose, users must not notice any downtime.","Hangi seçeneği seçersek seçelim, kullanıcılar hiçbir kesinti fark etmemeli."]
];
// Kelime ipuçları
const G={unless:"-madıkça",although:"-e rağmen",without:"-sız / olmadan",remain:"kalmak",failing:"başarısız olmak",safely:"güvenle",must:"-meli",should:"-meli",before:"önce",after:"sonra",during:"süresince",yesterday:"dün",today:"bugün",tomorrow:"yarın",immediately:"hemen",carefully:"dikkatlice",again:"tekrar",please:"lütfen",
meeting:"toplantı",starts:"başlar",ten:"on",morning:"sabah",send:"göndermek",me:"bana",latest:"en son",version:"sürüm",finish:"bitirmek",task:"görev",lunch:"öğle yemeği",works:"çalışır",all:"tüm",devices:"cihazlar",let:"izin vermek",know:"bilmek",if:"eğer",you:"sen / siz",have:"sahip olmak",any:"herhangi",questions:"sorular",our:"bizim",team:"ekip",fixed:"düzeltti",three:"üç",bugs:"hatalar",bug:"hata",week:"hafta",app:"uygulama",older:"daha eski",phones:"telefonlar",release:"yayın",loads:"yüklenir",slowly:"yavaşça",because:"çünkü",images:"görseller",too:"çok / fazla",large:"büyük",build:"derleme",fails:"başarısız olur",roll:"yuvarlamak (roll back: geri almak)",back:"geri",last:"son",change:"değişiklik",working:"çalışıyor",on:"üzerinde",issue:"sorun",since:"-den beri",monday:"pazartesi",could:"-ebilir misin",my:"benim",when:"-dığında",time:"zaman",deadline:"son tarih",moved:"taşındı / ertelendi",next:"gelecek",friday:"cuma",had:"-mış olsaydık",written:"yazılmış",more:"daha fazla",tests:"testler",would:"-erdi",caught:"yakalanmış",earlier:"daha erken",turned:"döndü (turn out: ortaya çıkmak)",caused:"neden olunmuş",outdated:"eskimiş",cache:"önbellek",despite:"-e rağmen",tight:"sıkı",delivered:"teslim etti",every:"her",planned:"planlanmış",did:"yaptı (vurgu)",improve:"iyileştirmek",speed:"hız",but:"ama",also:"ayrıca",reduced:"azalttı",costs:"maliyetler",weigh:"tartmak",benefits:"faydalar",against:"karşı",risks:"riskler",deciding:"karar vermek",whichever:"hangisi olursa",option:"seçenek",choose:"seçmek",users:"kullanıcılar",notice:"fark etmek",downtime:"kesinti süresi"};
N.forEach(n=>G[n[0]]=n[1]);A.forEach(a=>G[a[0]]=a[1]);V.forEach(v=>{G[v[0]]=v[2];G[v[1]]=v[2]+" (-ildi/-miş)"});
