/* ---------- Veri: kelime listeleri (en, tr, tr-belirtme hali) ---------- */
const N=[["report","rapor","raporu"],["request","istek","isteği"],["file","dosya","dosyayı"],["message","mesaj","mesajı"],["record","kayıt","kaydı"],["profile","profil","profili"],["email","e-posta","e-postayı"],["setting","ayar","ayarı"],["table","tablo","tabloyu"],["account","hesap","hesabı"],["password","şifre","şifreyi"],["invoice","fatura","faturayı"],["order","sipariş","siparişi"],["schedule","program","programı"],["contract","sözleşme","sözleşmeyi"],["policy","politika","politikayı"],["log","günlük","günlüğü"],["backup","yedek","yedeği"],["form","form","formu"],["page","sayfa","sayfayı"],["code","kod","kodu"],["server","sunucu","sunucuyu"],["database","veritabanı","veritabanını"],["plan","plan","planı"],["document","belge","belgeyi"],["feature","özellik","özelliği"],["ticket","talep","talebi"],["budget","bütçe","bütçeyi"],["customer","müşteri","müşteriyi"],["campaign","kampanya","kampanyayı"],["pipeline","işlem hattı","işlem hattını"],["branch","dal","dalı"],["migration","geçiş","geçişi"],["secret","gizli anahtar","gizli anahtarı"],["role","rol","rolü"],["query","sorgu","sorguyu"],["build","derleme","derlemeyi"],["key","anahtar","anahtarı"],["workflow","iş akışı","iş akışını"],["spreadsheet","tablo","tabloyu"]];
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
["restore","restored","geri yüklemek","geri yüklüyoruz","geri yükleyin","geri yüklendi","geri yüklenmelidir","geri yüklenmemelidir","geri yüklememek","geri yüklenmedikçe"],
["deploy","deployed","dağıtmak","dağıtıyoruz","dağıtın","dağıtıldı","dağıtılmalıdır","dağıtılmamalıdır","dağıtmamak","dağıtılmadıkça"],
["merge","merged","birleştirmek","birleştiriyoruz","birleştirin","birleştirildi","birleştirilmelidir","birleştirilmemelidir","birleştirmemek","birleştirilmedikçe"],
["rotate","rotated","yenilemek","yeniliyoruz","yenileyin","yenilendi","yenilenmelidir","yenilenmemelidir","yenilememek","yenilenmedikçe"],
["validate","validated","doğrulamak","doğruluyoruz","doğrulayın","doğrulandı","doğrulanmalıdır","doğrulanmamalıdır","doğrulamamak","doğrulanmadıkça"]];
const A=[["ready","hazır"],["slow","yavaş"],["new","yeni"],["old","eski"],["safe","güvenli"],["wrong","yanlış"],["clear","net"],["important","önemli"],["incomplete","eksik"],["unavailable","ulaşılamaz"],["valid","geçerli"],["invalid","geçersiz"]];
const T=[["before the release","yayından önce"],["after the deployment","dağıtımdan sonra"],["during the migration","geçiş sırasında"],["before the meeting","toplantıdan önce"],["after the review","incelemeden sonra"],["before the audit","denetimden önce"],["during the testing phase","test aşamasında"],["after the incident","olaydan sonra"]];
const D=["today|bugün","tomorrow|yarın","again|tekrar","carefully|dikkatlice","immediately|hemen"];
// N/V/A listelerinde zorlanılan kelimeler daha sık seçilir (wordWeight app.js'te)
const pick=a=>{
  if((a===N||a===V||a===A)&&typeof wordWeight==="function"){
    const ws=a.map(x=>wordWeight(x[0]));let r=Math.random()*ws.reduce((p,c)=>p+c,0);
    for(let i=0;i<a.length;i++){r-=ws[i];if(r<0)return a[i]}
  }
  return a[Math.random()*a.length|0];
};
const two=a=>{const x=pick(a);let y;do{y=pick(a)}while(y===x);return[x,y]};
const cap=s=>s[0].toUpperCase()+s.slice(1);

/* ---------- Şablonlar: [seviye, üretici] -> [İngilizce, Türkçe] ---------- */
const TPL=[
// B1
["B1",()=>{const n=pick(N),a=pick(A);return[`The ${n[0]} is ${a[0]}.`,`${cap(n[1])} ${a[1]}.`]}],
["B1",()=>{const n=pick(N),v=pick(V),d=pick(D).split("|");return[`We ${v[0]} the ${n[0]} ${d[0]}.`,`${cap(d[1])} ${n[2]} ${v[3]}.`]}],
["B1",()=>{const n=pick(N),v=pick(V);return[`Please ${v[0]} the ${n[0]}.`,`Lütfen ${n[2]} ${v[4]}.`]}],
["B1",()=>{const n=pick(N),v=pick(V);return[`The ${n[0]} was ${v[1]} yesterday.`,`${cap(n[1])} dün ${v[5]}.`]}],
["B1",()=>{const n=pick(N),a=pick(A.filter(x=>!/^(un|in)/.test(x[0])));return[`I think the ${n[0]} is not ${a[0]}.`,`Bence ${n[1]} ${a[1]} değil.`]}],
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
["C1","Whichever option we choose, users must not notice any downtime.","Hangi seçeneği seçersek seçelim, kullanıcılar hiçbir kesinti fark etmemeli."],
// Günlük iş sohbeti tarzı genel cümleler
["B1","Be right back.","Hemen dönüyorum."],
["B1","I'm back.","Geri döndüm."],
["B1","Can you check now?","Şimdi kontrol edebilir misin?"],
["B1","Your migration was successful!","Geçişin başarılı oldu!"],
["B1","It seems to be solved now.","Şimdi çözülmüş gibi görünüyor."],
["B1","I had to reset my password.","Şifremi sıfırlamak zorunda kaldım."],
["B1","Yeah, that did the trick.","Evet, bu işe yaradı."],
["B1","I found the comment!","Yorumu buldum!"],
["B1","I will be slightly late for the daily standup.","Günlük toplantıya biraz geç kalacağım."],
["B1","Please start without me.","Lütfen bensiz başlayın."],
["B1","Hi team, I'm out of office today.","Merhaba ekip, bugün ofis dışındayım."],
["B1","I can take this one.","Bunu ben alabilirim."],
["B1","Thank you for the help!","Yardımın için teşekkürler!"],
["B1","Did I miss anything interesting?","İlginç bir şey kaçırdım mı?"],
["B1","I will ping you when the time comes.","Zamanı gelince sana yazarım."],
["B1","Just double checking the logs.","Sadece günlükleri tekrar kontrol ediyorum."],
["B1","Good news! I've fixed the problem.","İyi haber! Sorunu düzelttim."],
["B1","I still cannot update the release.","Hâlâ sürümü güncelleyemiyorum."],
["B1","Planning is done!","Planlama bitti!"],
["B1","Ok, I'll close the ticket then.","Tamam, o zaman talebi kapatacağım."],
["B1","The kids are sick, so I need to stay home.","Çocuklar hasta, bu yüzden evde kalmam gerekiyor."],
["B1","I'll be away for about one hour today.","Bugün yaklaşık bir saat yokum."],
["B1","Can someone fetch me the user ID?","Biri bana kullanıcı kimliğini bulabilir mi?"],
["B1","Can you raise a ticket for this?","Bunun için bir talep açabilir misin?"],
["B1","Are others facing any lag on the board?","Başkaları da panoda gecikme yaşıyor mu?"],
["B1","The smoke test ran with no errors.","Duman testi hatasız çalıştı."],
["B1","I won't be able to join the standup today.","Bugün günlük toplantıya katılamayacağım."],
["B1","The release automation has been added.","Sürüm otomasyonu eklendi."],
["B1","This needs a proper investigation.","Bunun düzgün bir şekilde incelenmesi gerekiyor."],
["B1","I'm checking the key changes on staging now.","Şu an staging ortamındaki anahtar değişikliklerini kontrol ediyorum."],
["B2","Any update on the release page access?","Sürüm sayfası erişimiyle ilgili bir gelişme var mı?"],
["B2","Can we please get a priority PR review on this?","Bunun için öncelikli bir PR incelemesi alabilir miyiz lütfen?"],
["B2","If you move planning to the fourteenth, I will miss it.","Planlamayı ayın on dördüne alırsan kaçıracağım."],
["B2","Not for now, but this needs to be taken care of.","Şimdilik değil, ama bununla ilgilenilmesi gerekiyor."],
["B2","We will need to disable it in our workflows.","Bunu iş akışlarımızda devre dışı bırakmamız gerekecek."],
["B2","I think we can just remove it before it gets disabled.","Bence devre dışı bırakılmadan önce onu kaldırabiliriz."],
["B2","Something caused them to show after one was added.","Biri eklendikten sonra bir şey onların görünmesine neden oldu."],
["B2","Can you pop a ticket in and ping me the ID?","Bir talep açıp numarasını bana yazabilir misin?"],
["B2","Please do not use old epics that are already closed.","Lütfen zaten kapanmış eski epikleri kullanmayın."],
["B2","They could be lost forever and not noticed.","Sonsuza dek kaybolup fark edilmeyebilirler."],
["B2","The build is failing since the last merge.","Son birleştirmeden beri derleme başarısız oluyor."],
["B2","The pipeline is stuck and we can't proceed.","İşlem hattı takıldı ve ilerleyemiyoruz."],
["B2","No errors came back and the logs are clean.","Hiç hata dönmedi ve günlükler temiz."],
["B2","Are we good to deploy it to production?","Bunu canlıya dağıtmaya hazır mıyız?"],
["B2","It was merged, tested on staging and deployed to production.","Birleştirildi, staging'de test edildi ve canlıya dağıtıldı."],
["B2","It has been failing since last weekend.","Geçen hafta sonundan beri başarısız oluyor."],
["B2","I don't think we changed anything on production on that date.","O tarihte canlıda bir şey değiştirdiğimizi sanmıyorum."],
["B2","Can we use this table as part of our standup today?","Bu tabloyu bugünkü toplantımızın bir parçası olarak kullanabilir miyiz?"],
["B2","We don't have enough rights to read those logs.","O günlükleri okumak için yeterli yetkimiz yok."],
["B2","Some logs might not be accessible at the moment.","Bazı günlüklere şu an erişilemeyebilir."],
["B2","I'm blocked until my access request is approved.","Erişim isteğim onaylanana kadar ilerleyemiyorum."],
["B2","Could you send me the configuration of this role?","Bana bu rolün yapılandırmasını gönderebilir misin?"],
["B2","Both changes are pushed, and both PRs are still drafts.","İki değişiklik de gönderildi ve iki PR da hâlâ taslak."],
["B2","Most of these might not have been redeployed yet.","Bunların çoğu henüz yeniden dağıtılmamış olabilir."],
["B2","Can you compare the spreadsheet with reality, please?","Tabloyu gerçek durumla karşılaştırabilir misin lütfen?"],
["B2","If we are ok for production, please let me know.","Canlı için uygunsak lütfen bana haber verin."],
["B2","You can sign commits using an SSH key too.","Commit'leri bir SSH anahtarıyla da imzalayabilirsin."],
["B2","I'll try to catch the meetings, but here are my updates.","Toplantılara yetişmeye çalışacağım ama güncellemelerim şunlar."],
["B2","I've made an update on my PR after the feedback.","Geri bildirimden sonra PR'ımı güncelledim."],
["B2","I'm still waiting for some answers to my questions.","Sorularıma hâlâ bazı yanıtlar bekliyorum."],
["B2","I think this needs a ticket, as it may be a lot of work.","Çok iş olabileceği için bence bunun bir talebi olmalı."],
["B2","Before you go offline, please send me the latest status.","Çevrimdışı olmadan önce lütfen bana son durumu gönderin."],
["B2","If not, what is a good ETA for deployment?","Değilse, dağıtım için tahmini süre nedir?"],
["B2","Is there any tool we can use to verify everything is fixed?","Her şeyin düzeltildiğini doğrulamak için kullanabileceğimiz bir araç var mı?"],
["B2","As long as you covered the list, you should be good.","Listeyi tamamladığın sürece sorun olmamalı."],
["B2","Whenever you talk about a feature, mention the feature name.","Bir özellikten bahsettiğinde, özelliğin adını söyle."],
["B2","No response or additional action is required at this time.","Şu an herhangi bir yanıt veya ek işlem gerekmiyor."],
["B2","It's written suite, but pronounced sweet.","Suite diye yazılır ama sweet diye okunur."],
["C1","Given the deployment dates, the problem was not caused by the latest deployments.","Dağıtım tarihleri göz önüne alındığında, sorun son dağıtımlardan kaynaklanmadı."],
["C1","If most flags are noise, reviewers approve without reading.","Uyarıların çoğu gürültüyse, inceleyenler okumadan onaylar."],
["C1","A small bug must never hide a serious security problem.","Küçük bir hata asla ciddi bir güvenlik sorununu gizlememelidir."],
["C1","This is a security-relevant control, so it needs a tech lead review.","Bu güvenlikle ilgili bir kontrol, bu yüzden teknik lider incelemesi gerekiyor."],
["C1","The change only applies to pull requests opened after it merges.","Değişiklik yalnızca birleştikten sonra açılan çekme isteklerine uygulanır."],
["C1","If we change the passwords on two servers, we must test both.","İki sunucuda şifreleri değiştirirsek, ikisini de test etmeliyiz."],
["C1","The report joins the tables on the name only, so some rows appear twice.","Rapor tabloları yalnızca isme göre birleştiriyor, bu yüzden bazı satırlar iki kez görünüyor."],
["C1","Usernames must be unique within each team, but not across the company.","Kullanıcı adları her ekip içinde benzersiz olmalı, ama tüm şirkette değil."],
["C1","A permanent delete would simplify the logic substantially.","Kalıcı silme mantığı önemli ölçüde basitleştirirdi."],
["C1","After thirty days, it will be impossible to restore the deleted files.","Otuz gün sonra silinen dosyaları geri yüklemek imkânsız olacak."],
["C1","Deploys to main will work as soon as the first PR is merged.","İlk PR birleştirilir birleştirilmez main dağıtımları çalışacak."],
["C1","The new rule only allows the main branch, so other branches would still fail.","Yeni kural yalnızca main dalına izin veriyor, bu yüzden diğer dallar yine başarısız olur."],
["C1","There is no real advantage to using an admin account just to read the logs.","Sadece günlükleri okumak için yönetici hesabı kullanmanın gerçek bir avantajı yok."],
["C1","I'd leave it alone for now and revisit it if anything changes.","Şimdilik ona dokunmazdım, bir şey değişirse yeniden bakardım."],
["C1","It undersells the fix a little, so a broader title is optional.","Düzeltmeyi biraz hafife alıyor, bu yüzden daha geniş bir başlık isteğe bağlı."],
["C1","Don't celebrate yet, they are replacing one tool with two.","Henüz kutlamayın, bir aracı ikisiyle değiştiriyorlar."],
["C1","That's pretty reductive, considering it lives in the same workflow as deployments.","Dağıtımlarla aynı iş akışında durduğu düşünülürse bu oldukça indirgeyici."],
["C1","These keywords help when searching our documentation.","Bu anahtar kelimeler belgelerimizde arama yaparken yardımcı olur."],
["C1","It's better to have them for the moment rather than not.","Şimdilik olmamasındansa olması daha iyi."],
["C1","Once the filter is turned on, suspicious messages will be blocked automatically.","Filtre açılınca şüpheli mesajlar otomatik olarak engellenecek."],
["C1","Can you stop the bot from closing the tickets automatically?","Botun talepleri otomatik olarak kapatmasını engelleyebilir misin?"]
];
// Kelime ipuçları
const G={unless:"-madıkça",although:"-e rağmen",without:"-sız / olmadan",remain:"kalmak",failing:"başarısız olmak",safely:"güvenle",must:"-meli",should:"-meli",before:"önce",after:"sonra",during:"süresince",yesterday:"dün",today:"bugün",tomorrow:"yarın",immediately:"hemen",carefully:"dikkatlice",again:"tekrar",please:"lütfen",
meeting:"toplantı",starts:"başlar",ten:"on",morning:"sabah",send:"göndermek",me:"bana",latest:"en son",version:"sürüm",finish:"bitirmek",task:"görev",lunch:"öğle yemeği",works:"çalışır",all:"tüm",devices:"cihazlar",let:"izin vermek",know:"bilmek",if:"eğer",you:"sen / siz",have:"sahip olmak",any:"herhangi",questions:"sorular",our:"bizim",team:"ekip",fixed:"düzeltti",three:"üç",bugs:"hatalar",bug:"hata",week:"hafta",app:"uygulama",older:"daha eski",phones:"telefonlar",release:"yayın",loads:"yüklenir",slowly:"yavaşça",because:"çünkü",images:"görseller",too:"çok / fazla",large:"büyük",build:"derleme",fails:"başarısız olur",roll:"yuvarlamak (roll back: geri almak)",back:"geri",last:"son",change:"değişiklik",working:"çalışıyor",on:"üzerinde",issue:"sorun",since:"-den beri",monday:"pazartesi",could:"-ebilir misin",my:"benim",when:"-dığında",time:"zaman",deadline:"son tarih",moved:"taşındı / ertelendi",next:"gelecek",friday:"cuma",had:"-mış olsaydık",written:"yazılmış",more:"daha fazla",tests:"testler",would:"-erdi",caught:"yakalanmış",earlier:"daha erken",turned:"döndü (turn out: ortaya çıkmak)",caused:"neden olunmuş",outdated:"eskimiş",cache:"önbellek",despite:"-e rağmen",tight:"sıkı",delivered:"teslim etti",every:"her",planned:"planlanmış",did:"yaptı (vurgu)",improve:"iyileştirmek",speed:"hız",but:"ama",also:"ayrıca",reduced:"azalttı",costs:"maliyetler",weigh:"tartmak",benefits:"faydalar",against:"karşı",risks:"riskler",deciding:"karar vermek",whichever:"hangisi olursa",option:"seçenek",choose:"seçmek",users:"kullanıcılar",notice:"fark etmek",downtime:"kesinti süresi"};
N.forEach(n=>G[n[0]]=n[1]);A.forEach(a=>G[a[0]]=a[1]);V.forEach(v=>{G[v[0]]=v[2];G[v[1]]=v[2]+" (-ildi/-miş)"});
// Sohbet cümleleri için ek ipuçları (var olanları ezmez)
const CHAT_G={right:"hemen / doğru","i'm":"ben ...-im",now:"şimdi",your:"senin",successful:"başarılı",seems:"gibi görünüyor",solved:"çözülmüş",reset:"sıfırlamak",yeah:"evet",trick:"hile (do the trick: işe yaramak)",found:"buldu",comment:"yorum",slightly:"biraz",late:"geç",daily:"günlük",standup:"kısa günlük toplantı",start:"başlamak",hi:"merhaba",office:"ofis",take:"almak",one:"bir / tane",thank:"teşekkür etmek",help:"yardım",miss:"kaçırmak",anything:"herhangi bir şey",interesting:"ilginç",ping:"mesaj atmak",comes:"gelir",others:"diğerleri",facing:"karşılaşıyor",lag:"gecikme",board:"pano",just:"sadece",double:"çift (double check: tekrar kontrol)",checking:"kontrol ediyor",logs:"günlükler / loglar",good:"iyi",news:"haber","i've":"ben ...-dim",problem:"sorun",access:"erişim",still:"hâlâ",planning:"planlama",done:"bitti",ok:"tamam","i'll":"ben ...-eceğim",close:"kapatmak",then:"o zaman",production:"canlı ortam",changes:"değişiklikler",staging:"canlı öncesi test ortamı",kids:"çocuklar",sick:"hasta",home:"ev",away:"uzakta",about:"yaklaşık / hakkında",hour:"saat",someone:"biri",fetch:"getirmek",id:"kimlik / numara",priority:"öncelik",pr:"çekme isteği (pull request)",prs:"çekme istekleri",move:"taşımak",fourteenth:"on dördüncü",taken:"alınmış (take care of: ilgilenmek)",care:"özen",disable:"devre dışı bırakmak",disabled:"devre dışı",workflows:"iş akışları",remove:"kaldırmak",something:"bir şey",show:"görünmek",added:"eklendi",pop:"(pop in: hızlıca eklemek)",do:"yapmak",use:"kullanmak",epics:"epikler (büyük iş grupları)",already:"zaten",closed:"kapalı",lost:"kaybolmuş",forever:"sonsuza dek",noticed:"fark edilmiş",stuck:"takılı",proceed:"ilerlemek","can't":"-emiyoruz",errors:"hatalar",came:"geldi",clean:"temiz",smoke:"duman (smoke test: hızlı kontrol)",uat:"kullanıcı kabul testi ortamı",ran:"çalıştı",weekend:"hafta sonu","don't":"-me / -mıyorum",changed:"değiştirdi",date:"tarih",proper:"düzgün",investigation:"inceleme",raise:"açmak (ticket)",part:"parça",enough:"yeterli",rights:"yetkiler",read:"okumak",those:"şunlar",might:"-ebilir",accessible:"erişilebilir",moment:"an",blocked:"engellenmiş / takılmış",until:"-e kadar",could:"-ebilir misin",configuration:"yapılandırma",pushed:"gönderildi (push)",drafts:"taslaklar",most:"çoğu",these:"bunlar",redeployed:"yeniden dağıtılmış",yet:"henüz",compare:"karşılaştırmak",reality:"gerçeklik","won't":"-meyecek",able:"-ebilmek",join:"katılmak",sign:"imzalamak",commits:"commit'ler (kayıtlar)",using:"kullanarak",ssh:"SSH",try:"denemek",catch:"yetişmek / yakalamak",meetings:"toplantılar",here:"işte / burada",updates:"güncellemeler",made:"yaptı",feedback:"geri bildirim",waiting:"bekliyor",some:"bazı",answers:"yanıtlar",lot:"çok (a lot of)",work:"iş",automation:"otomasyon",go:"gitmek",offline:"çevrimdışı",status:"durum",what:"ne",eta:"tahmini süre",deployment:"dağıtım",there:"orada (there is: var)",tool:"araç",verify:"doğrulamak",everything:"her şey",long:"uzun (as long as: -dığı sürece)",covered:"kapsadın",list:"liste",talk:"konuşmak",mention:"bahsetmek",name:"isim",response:"yanıt",additional:"ek",action:"eylem",required:"gerekli","it's":"o ...-dır",suite:"takım (süit)",pronounced:"telaffuz edilir",sweet:"tatlı",given:"göz önüne alındığında",dates:"tarihler",latest:"en son",deployments:"dağıtımlar",problems:"sorunlar",flags:"uyarılar",noise:"gürültü",reviewers:"inceleyenler",reading:"okuma",parsing:"ayrıştırma",mistake:"hata",never:"asla",hide:"gizlemek",destructive:"yıkıcı",statement:"komut / ifade","security-relevant":"güvenlikle ilgili",control:"kontrol",tech:"teknik",lead:"lider",applies:"uygulanır",pull:"çekmek",requests:"istekler",merges:"birleşir",secrets:"gizli anahtarlar",two:"iki",regions:"bölgeler",both:"ikisi de",joins:"birleştirir",tables:"tablolar",rows:"satırlar",appear:"görünmek",twice:"iki kez",uniqueness:"benzersizlik",enforced:"zorunlu kılınmış",at:"-de",country:"ülke",level:"düzey",globally:"genel düzeyde",permanent:"kalıcı",simplify:"basitleştirmek",substantially:"önemli ölçüde","fourteen-day":"on dört günlük",window:"süre / pencere",impossible:"imkânsız",put:"koymak",pieces:"parçalar",together:"bir araya",deploys:"dağıtımlar",main:"ana dal (main)",soon:"yakında (as soon as: -ır -mez)",first:"ilk",new:"yeni",trusts:"güvenir",pushes:"gönderimler",would:"-erdi",fail:"başarısız olmak",advantage:"avantaj",assuming:"üstlenmek",view:"görüntülemek","i'd":"ben ...-erdim",leave:"bırakmak",alone:"yalnız (leave alone: dokunmamak)",revisit:"yeniden bakmak",undersells:"hafife alır",little:"biraz",broader:"daha geniş",title:"başlık",optional:"isteğe bağlı",celebrate:"kutlamak",they:"onlar",them:"onları",replacing:"değiştiriyor","that's":"bu ...-dır",pretty:"oldukça",reductive:"indirgeyici",considering:"düşünülürse",lives:"bulunur",whenever:"ne zaman ... -se",feature:"özellik",keywords:"anahtar kelimeler",consulting:"danışmak",ai:"yapay zekâ",documentation:"belgeler",better:"daha iyi",rather:"(rather than: -mektense)",than:"-den",once:"-ince / bir kez",block:"engelleme",mode:"mod",matching:"eşleşen",traffic:"trafik",actively:"aktif olarak",stop:"durdurmak (stop from: -mesini engellemek)",serious:"ciddi",security:"güvenlik",passwords:"şifreler",servers:"sunucular",usernames:"kullanıcı adları",unique:"benzersiz",within:"içinde",each:"her",across:"genelinde",company:"şirket",thirty:"otuz",days:"günler",deleted:"silinmiş",files:"dosyalar",rule:"kural",allows:"izin verir",branches:"dallar",other:"diğer",admin:"yönetici",account:"hesap",filter:"filtre",suspicious:"şüpheli",messages:"mesajlar",blocked:"engellenmiş",automatically:"otomatik olarak",bot:"bot",closing:"kapatma",searching:"arama",tested:"test edildi",name:"isim",some:"bazı",sizing:"boyutlandırma",tickets:"talepler",yes:"evet",has:"sahip",fixed:"düzeltilmiş",gets:"olur",needs:"ihtiyaç duyar",get:"almak",or:"veya",from:"-den"};
for(const k in CHAT_G) if(!(k in G)) G[k]=CHAT_G[k];
