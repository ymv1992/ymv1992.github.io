/* Mein Chaos — offline pocket dictionary: every German word used in the app's local content, with forms.
   Tap any German word to see it. Format per line: word|meaning. Unknown words fall back to stems and compounds. */
(function (g) {
  'use strict';
  const MC = g.MC; const GL = MC.GL = {};
  const RAW = `
a|a (in names/letters)
aber|but
abfahrt|die Abfahrt — departure
absender|der Absender — sender (on a letter)
absichtlich|on purpose, deliberately
abteil|das Abteil — train compartment
alles|everything
allmählich|gradually, slowly
als|as; than; when (past)
also|so, therefore (not “also”)
alt|old
am|at the / on the (an + dem)
amerikanerin|die Amerikanerin — American woman
amoi|Bavarian: once (= einmal)
an|at, on, to
andere|other; the other one
anfang|der Anfang — beginning
angefangen|started (anfangen)
angehängt|attached (anhängen)
angerufen|called, phoned (anrufen)
angesehen|looked at (ansehen)
angst|die Angst — fear; Angst haben = to be afraid
anhabe|have on, am wearing (anhaben)
anprobe|die Anprobe — fitting (clothes)
anruf|der Anruf — phone call
anrufst|you call (anrufen)
ansehen|to look at
antik|antique
antwort|die Antwort — answer
antworte|answer; I answer (antworten)
antworten|to answer
antwortest|you answer (antworten)
argument|das Argument — argument (a point, not a fight)
arrogant|arrogant
arschloch|das Arschloch — arsehole (vulgar)
auch|also, too
auf|on, onto; open
aufgeführt|performed, staged (aufführen)
aufgesetzt|drawn up (a document); put on (aufsetzen)
aufheben|to keep, save; pick up
augen|die Augen — eyes (das Auge)
auktion|die Auktion — auction
aus|out of, from; over, finished
ausgeliehen|borrowed (ausleihen)
ausnahme|die Ausnahme — exception
ausrede|die Ausrede — excuse
aussieht|looks (aussehen: wie er aussieht = what he looks like)
außer|except, apart from
badezimmer|das Badezimmer — bathroom
barista|der/die Barista — barista
begleitung|die Begleitung — company, escort
behalt|keep (casual: behalt es = keep it)
behalte|keep; I keep (behalten)
behaupten|to claim
bei|at, with, at someone’s place
beide|both
beiden|both (euch beiden = you two)
bekomme|get, receive; I get (bekommen — not “become”!)
bekommst|you get (bekommen)
beleidigt|offended; insults (beleidigen)
beleidigung|die Beleidigung — insult
beobachtung|die Beobachtung — observation
beschreiben|to describe
beschrieben|described (beschreiben)
besser|better
bessere|better (eine bessere Ausrede)
beste|best; das Beste = the best thing
bestehst|you insist (bestehen auf)
bestellt|ordered (bestellen)
bestrafen|to punish
betonen|to stress, emphasise
bevor|before
bewege|move; I move (bewegen)
beweisstück|das Beweisstück — piece of evidence
bezahle|pay; I pay (bezahlen)
bezahlt|paid (bezahlen)
bezaubernd|enchanting, charming
bibliothek|die Bibliothek — library
biete|offer, bid; I bid (bieten)
bin|am (ich bin)
bis|until; by
bisschen|a bit; ein bisschen = a little
bist|are (du bist)
bitte|please; you’re welcome
bleib|stay (du-command)
bleibe|stay; I stay (bleiben)
bleiben|to stay
bleibt|stays (bleiben)
blättern|to turn pages, leaf through
bon|der Bon — receipt
brauche|need; I need (brauchen)
brauchst|you need (brauchen)
bremse|die Bremse — brake
brezel|die Brezel — pretzel
brief|der Brief — letter
briefe|die Briefe — letters (der Brief)
bring|bring (du-command)
bringe|bring; I bring (bringen)
bringen|to bring
buchung|die Buchung — booking
code|der Code — code
croissants|die Croissants — croissants
da|there; here; since
dabei|with it; at the same time
damals|back then
damit|with it; so that
dann|then
darauf|on it; to that
darf|may, am allowed (dürfen)
das|the (neuter); that; which
dass|that (conjunction)
date|das Date — date (romantic)
davon|of it, from it
dein|your (du)
deine|your (du)
deinem|your (du, dative)
deinen|your (du, accusative masc.)
deiner|your (du)
dem|the (dative)
den|the (accusative masc. / dative plural)
denke|think; I think (denken)
denken|to think
der|the (masculine); who, which
deswegen|that’s why
deutsch|German (language)
di|Bavarian: you (= dich)
die|the (feminine / plural); who, which
dienstag|der Dienstag — Tuesday
dienstlich|on business, official
diese|this, these
diesen|this (accusative masc.)
dieses|this (neuter)
diesmal|this time
dich|you (du, accusative)
dir|(to) you (du, dative)
diskret|discreet
doch|but; yes (contradicting); after all
drei|three
dreihundert|three hundred
dritten|third
drüber|over it, about it (= darüber)
drücken|to press, push
du|you (informal)
dunkeln|im Dunkeln — in the dark
dächern|über den Dächern — above the rooftops (das Dach)
eben|just; simply (Dann bleiben Sie eben = then just stay)
echte|real, genuine
echter|real, genuine
ehrlich|honest(ly)
ehrliche|honest
ein|a, an; one
eine|a, an; one
einem|a (dative)
einen|a (accusative masc.)
einer|a (dative fem.); one of
einfach|simple; simply
eingebildet|conceited, vain; imagined
eingegeben|entered, typed in (eingeben)
einmal|once; noch einmal = once more
eins|one; one o’clock (um eins)
einsam|lonely
einschreiben|das Einschreiben — registered post
einverstanden|agreed
einzige|only; der Einzige = the only one
elegant|elegant
endlich|finally, at last
enterb|disinherit (casual: enterben)
enterbe|disinherit; I disinherit (enterben)
entscheiden|to decide
er|he; it (masc.)
erbstück|das Erbstück — heirloom
erfahren|to find out; experienced
erfolg|der Erfolg — success
erholt|recovered, rested (sich erholen)
erinnere|remember (ich erinnere mich = I remember)
erkläre|explain; I explain (erklären)
erklären|to explain
ernst|serious(ly)
erst|first; only (not until)
erste|first
erzähl|tell (du-command: erzähl mir = tell me)
erzähle|tell; I tell (erzählen)
erzählt|told (erzählen)
es|it; there
esse|eat; I eat (essen)
etwas|something; somewhat
euch|you (ihr, plural)
euro|der Euro — euro
fahren|to drive, go (by vehicle)
fahrstunde|die Fahrstunde — driving lesson
falsch|wrong
falschen|wrong (den falschen Code)
familienfeiern|die Familienfeiern — family occasions
fast|almost
fernseher|der Fernseher — TV set
fertig|ready, finished
finde|find; I find, I think (finden)
finden|to find; to think (an opinion)
fisch|der Fisch — fish
flug|der Flug — flight
fondue|das Fondue — fondue
foto|das Foto — photo
frag|ask (du-command)
frage|die Frage — question; I ask (fragen)
fragen|to ask
frau|die Frau — woman; Mrs
frei|free; available
freili|Bavarian: of course (= freilich)
freiwillig|voluntarily
fremde|die Fremde — stranger (female); eine Fremde
freund|der Freund — friend; boyfriend
freundin|die Freundin — friend; girlfriend
frühstück|das Frühstück — breakfast
frühstücke|have breakfast; I have breakfast (frühstücken)
frühstückt|has breakfast (frühstücken)
funktioniert|works (funktionieren)
futter|das Futter — lining (also animal feed)
fähre|die Fähre — ferry
führe|lead; I lead (führen)
füller|der Füller — fountain pen
fünfzig|fifty
für|for
ganze|whole, entire
gar|at all (gar nicht = not at all)
gebe|give; I give (geben)
gebeten|asked, requested (bitten)
gedächtnis|das Gedächtnis — memory
gefragt|asked (fragen)
gefunden|found (finden)
gefährlich|dangerous
gegangen|gone (gehen)
gegeben|given (geben)
gegen|against
gehasst|hated (hassen)
gehe|go; I go (gehen)
geht|goes; works (gehen; wie geht’s = how are you)
gehöre|belong; I belong (gehören)
geil|hot, awesome (slang)
geklaut|nicked, stolen (klauen, slang)
gelacht|laughed (lachen)
gelandet|landed (landen)
gelaunt|schlecht gelaunt — in a bad mood
gelesen|read (lesen)
gelogen|lied (lügen)
gelächelt|smiled (lächeln)
gelöscht|deleted (löschen)
gemacht|made, done (machen)
gemeint|meant (meinen)
genau|exactly
genug|enough
gerade|just, right now; straight
geregnet|rained (regnen)
gerettet|rescued, saved (retten)
gerne|gladly; I’d like to
gesagt|said (sagen)
geschichte|die Geschichte — story; history
geschickt|sent (schicken); skilful
geschlafen|slept (schlafen)
geschlossen|closed (schließen)
geschmack|der Geschmack — taste
geschrieben|written (schreiben)
geschäftlich|on business
gesicht|das Gesicht — face
gespielt|played; acted, faked (spielen)
gespült|washed up, rinsed (spülen)
gestern|yesterday
gestohlen|stolen (stehlen)
getippt|typed (tippen)
getrunken|drunk (trinken)
gewinnst|you win (gewinnen)
geöffnet|opened (öffnen)
gib|give (du-command)
gibt|gives; es gibt = there is/are
gift|das Gift — poison (not “gift”!)
glaube|believe, think; I think (glauben)
gleiche|same
glühwein|der Glühwein — mulled wine
groß|big, tall
große|big, great
großmutter|die Großmutter — grandmother
gut|good; well
gute|good
guten|good (Guten Morgen)
gutes|good (neuter)
hab|have (casual: ich hab)
habe|have; I have (haben)
haben|to have
halb|half
hallo|hello
hals|der Hals — neck, throat
halt|just (filler); stop!
halte|hold, keep; I hold (halten)
handschrift|die Handschrift — handwriting
handschuh|der Handschuh — glove (lit. hand-shoe)
hängen|to hang
hass|der Hass — hate
hasse|hate; I hate (hassen)
hasst|hate(s) (hassen)
hast|have (du hast)
hat|has (haben)
hatte|had (haben)
haus|das Haus — house; building
hause|zu Hause — at home; nach Hause — home(wards)
heiß|hot
helfe|help; I help (helfen)
heraus|out (herausfinden = to find out)
herd|der Herd — stove, cooker
herr|der Herr — gentleman; Mr
herz|das Herz — heart
heute|today
hier|here
hinweis|der Hinweis — clue, hint
hm|hm
hochzeit|die Hochzeit — wedding
hoibe|Bavarian: a half-litre of beer (= Halbe)
hol|fetch, get (du-command: holen)
holen|to fetch, get
hör|listen; hear (du-command)
hörbuch|das Hörbuch — audiobook
höre|hear; I hear (hören)
hören|to hear, listen
hörst|you hear (hören)
hört|hears (hören)
hä|huh?
händchenhalten|das Händchenhalten — holding hands
hände|die Hände — hands (die Hand)
hätte|would have (haben)
höflich|polite
ich|I
idee|die Idee — idea
idiot|der Idiot — idiot
ihn|him; it (masc., accusative)
ihnen|(to) them; Ihnen = (to) you (formal)
ihr|her; their; you (plural); Ihr = your (formal)
ihre|her; their; Ihre = your (formal)
im|in the (in + dem)
immer|always
in|in, into
ins|into the (in + das)
inventar|das Inventar — inventory
irgendwas|anything, something (casual)
isst|eat(s) (essen)
ist|is (sein)
ja|yes; (filler) after all
jahr|das Jahr — year
jahre|die Jahre — years
jahren|years (vor Jahren = years ago; seit Jahren)
jawohl|yes indeed, absolutely
je|ever; je … desto = the … the
jeden|every (accusative masc.)
jeder|everyone; every
jedes|every (neuter)
jemand|someone
jetzt|now
jo|yeah (southern)
jüngere|younger
kabinett|das Kabinett — cabinet
kaffee|der Kaffee — coffee
kaffeetasse|die Kaffeetasse — coffee cup
kalte|cold
kamera|die Kamera — camera
kammermusik|die Kammermusik — chamber music
kann|can (können)
kapitel|das Kapitel — chapter
karte|die Karte — card; map; ticket
kassenbon|der Kassenbon — till receipt
kater|der Kater — hangover; tomcat
kauf|buy (du-command)
kein|no, not a
keine|no, not a; none
kennen|to know (a person, a place)
kennengelernt|met (kennenlernen: wie wir uns kennengelernt haben)
kissen|das Kissen — cushion, pillow
klang|der Klang — sound; sounded (klingen)
klappe|die Klappe — flap; Klappe! = shut up (rude)
kleid|das Kleid — dress
kleingedruckten|das Kleingedruckte — the small print
klingel|die Klingel — doorbell
klingt|sounds (klingen)
kochduell|das Kochduell — cook-off
komm|come (du-command)
komme|come; I come (kommen)
kommt|comes (kommen)
konnten|could (können, past)
kopfkissen|das Kopfkissen — pillow
korrigiere|correct; I correct (korrigieren)
korrigiert|corrects; corrected (korrigieren)
kuchen|der Kuchen — cake
kurz|short; briefly
können|can, to be able to
könnte|could (können)
könnten|could (können)
küchentisch|der Küchentisch — kitchen table
kühlschrank|der Kühlschrank — fridge
lampe|die Lampe — lamp
lampen|die Lampen — lamps
lang|long
langer|long
langsam|slow(ly)
langsamer|slower
langweiliges|something boring
langzeitbelichtung|die Langzeitbelichtung — long exposure (photo)
lassen|to let; to leave; to have something done
laufe|run, walk; I run (laufen)
laut|loud
leck|lick (vulgar idiom: leck mich = screw you)
lehrer|der Lehrer — teacher
leider|unfortunately
leise|quiet(ly)
leiser|quieter
lernen|to learn
lernt|learns (lernen)
lese|read; I read (lesen)
lesen|to read; (vineyard) to harvest
letzte|last
licht|das Licht — light
liebe|die Liebe — love; I love (lieben); dear
lieber|rather; dear
liebling|der Liebling — darling
liebster|mein Liebster — my dearest
liegen|to lie (be lying)
liegt|lies, is lying (liegen)
lies|read (du-command)
liest|read(s) (lesen)
links|left
liste|die Liste — list
los|loose; off; was ist los = what’s wrong
lächerlich|ridiculous
lächle|smile; I smile (lächeln)
lügen|to lie (tell lies)
lügst|you lie (lügen)
mach|do, make (du-command)
mache|do, make; I do (machen)
machen|to do, make
machst|you do (machen)
macht|does, makes (machen)
mag|like (mögen: ich mag)
magst|you like (mögen)
mal|once; just (filler); times
mama|die Mama — mum
mann|der Mann — man; husband
mantel|der Mantel — coat
mehr|more
mei|Bavarian: oh my; my (= mein)
mein|my
meine|my
meinen|my (accusative masc.); to mean
meiner|my; mine
meinung|die Meinung — opinion
mensch|der Mensch — person, human; Mensch! = man!
merke|notice; I notice (merken)
mhm|mhm
mich|me (accusative)
minuten|die Minuten — minutes
mir|(to) me (dative)
mist|der Mist — rubbish; Mist! = damn!
mit|with
mitbringen|to bring along
mitte|die Mitte — middle (also Berlin-Mitte)
mitternacht|die Mitternacht — midnight
mogst|Bavarian: you like (= magst)
morgen|tomorrow; der Morgen — morning
muss|must (müssen)
musst|you must (müssen)
mutter|die Mutter — mother
müde|tired
müssen|to have to, must
na|well; so
nach|after; to (places)
nachbarn|die Nachbarn — neighbours
nachfragst|you ask again, follow up (nachfragen)
nachgibst|you give in (nachgeben)
nachricht|die Nachricht — message; news
nacht|die Nacht — night
nachtchor|der Nachtchor — night choir
nachtfalter|der Nachtfalter — moth (lit. night-folder)
nachtlese|die Nachtlese — night harvest
nachts|at night
nachtschicht|die Nachtschicht — night shift
nachtschichten|die Nachtschichten — night shifts
name|der Name — name
namen|name (den Namen)
namens|named, called
natürlich|of course; natural
nebenan|next door
nein|no
nennen|to call, name
neue|new
neuen|new
nicht|not
nichts|nothing
nicke|nod; I nod (nicken)
nie|never
niemals|never ever
niemand|nobody
niemandem|(to) nobody
nimmt|takes (nehmen)
noch|still; yet; noch mal = again
normal|normal(ly)
normalerweise|normally, usually
notaufnahme|die Notaufnahme — emergency room
notfall|der Notfall — emergency
nummer|die Nummer — number
nur|only, just
nächste|next
nächstes|next; als Nächstes = next
nähe|die Nähe — nearness; in der Nähe = nearby
ob|whether, if
oben|upstairs; above
oder|or
offen|open
oft|often
oh|oh
ohne|without
ohr|das Ohr — ear
okay|okay
oktober|der Oktober — October
operette|die Operette — operetta
ordnung|die Ordnung — order; in Ordnung = all right
orientierungssinn|der Orientierungssinn — sense of direction
original|original
paragraf|der Paragraf — clause, section
passiert|happened; happens (passieren)
petrichor|der Petrichor — the smell of rain on dry earth
pfiat|Bavarian: bye (pfiat di = God keep you)
pflaster|das Pflaster — plaster, band-aid
pilz|der Pilz — mushroom
plan|der Plan — plan
post|die Post — post, mail
probieren|to try, taste
problem|das Problem — problem
pullover|der Pullover — jumper, sweater
quatsch|der Quatsch — nonsense
radio|das Radio — radio
rechne|calculate; I calculate (rechnen)
rechnen|to calculate, reckon
recht|right; recht haben = to be right
rede|talk; I talk (reden)
reden|to talk
regeln|die Regeln — rules (die Regel)
rein|in (casual for herein); pure
reinkomme|come in; I come in (reinkommen)
reisen|to travel
reißverschluss|der Reißverschluss — zip
renovierung|die Renovierung — renovation
rest|der Rest — rest, remainder
retten|to rescue, save
rezeption|die Rezeption — reception (desk)
richtig|right, correct; really
richtige|right; die Richtige = the right one (woman)
riecht|smells (riechen)
ring|der Ring — ring
riss|der Riss — tear, rip
rose|die Rose — rose
ruf|call (du-command: ruf mich an)
rückwärts|backwards
rüber|over (casual for herüber: komm rüber = come over)
saal|der Saal — hall, auditorium
sag|say (du-command)
sagen|to say
sagst|you say (sagen)
sagt|says (sagen)
sauer|sour; annoyed, cross
schallplatten|die Schallplatten — vinyl records
schatz|der Schatz — treasure; darling
schaust|you look (schauen)
scheiße|shit (vulgar)
schick|send (du-command); chic
schlaf|der Schlaf — sleep; sleep! (command)
schlafen|to sleep
schlager|der Schlager — German pop song
schlecht|bad(ly)
schlechte|bad
schlechten|bad
schlechter|worse
schläfst|you sleep (schlafen)
schlüssel|der Schlüssel — key
schlüsseldienst|der Schlüsseldienst — locksmith service
schmeckt|tastes (schmecken)
schnarchst|you snore (schnarchen)
schnee|der Schnee — snow
schneiderin|die Schneiderin — dressmaker (woman)
schnell|fast, quick
schneller|faster
schod|Bavarian: a shame (= schade)
schon|already; (filler) surely
schreiben|to write
schwarz|black
schwer|heavy; difficult
schwester|die Schwester — sister
see|der See — lake; die See — sea
sehe|see; I see (sehen)
sehen|to see
sehr|very
sei|be (command); would be
seide|die Seide — silk
sein|to be; his
seine|his
seiner|his (dative/genitive)
seit|since; for (time)
seite|die Seite — side; page
sekunden|die Sekunden — seconds
sekundenkleber|der Sekundenkleber — superglue
selbst|myself, yourself…; even
sende|send, broadcast; I broadcast (senden)
senden|to send; to broadcast
sender|der Sender — transmitter; station
senfgelb|mustard yellow
servus|hi / bye (southern)
sich|oneself, himself, herself, themselves
sicherer|safer
sie|she; they; Sie = you (formal)
sieben|seven
siehst|you see (sehen); du siehst aus = you look
sieht|sees; sieht aus = looks
sind|are (sein)
singen|to sing
sitze|sit; I sit (sitzen)
sitzen|to sit
so|so, like this
sofa|das Sofa — sofa
sohn|der Sohn — son
solange|as long as
soll|should, am supposed to (sollen)
sollte|should (sollen)
sonnenaufgang|der Sonnenaufgang — sunrise
sonntag|der Sonntag — Sunday
sonst|otherwise, else
sorte|die Sorte — kind, sort
spiegel|der Spiegel — mirror
spiel|das Spiel — game; play (du-command)
spiele|play; I play (spielen)
spinnst|du spinnst — you’re crazy
sprache|die Sprache — language
sprachnachricht|die Sprachnachricht — voice message
steak|das Steak — steak
stehe|stand; I stand (stehen)
stehlen|to steal
steht|stands; is written (was steht da = what does it say)
stelle|die Stelle — spot, place; I put (stellen)
stellen|to put, place
sterne|die Sterne — stars
stiehlt|steals (stehlen)
stimme|die Stimme — voice; I agree (stimmen)
streich|strike out (du-command); der Streich — prank
strom|der Strom — electricity, power; current
stromausfall|der Stromausfall — power cut
studio|das Studio — studio
stuhllehne|die Stuhllehne — chair back
stunde|die Stunde — hour
stunden|die Stunden — hours
stück|das Stück — piece
süß|sweet
tag|der Tag — day
tage|die Tage — days
tante|die Tante — aunt
tanzschule|die Tanzschule — dance school
tasche|die Tasche — bag; pocket
tee|der Tee — tea
teil|der Teil — part
tenor|der Tenor — tenor
theater|das Theater — theatre; fuss, drama
thema|das Thema — topic
tipp|der Tipp — tip
tippst|you type (tippen)
toaster|der Toaster — toaster
toilettenfrau|die Toilettenfrau — toilet attendant
traust|you dare (sich trauen)
treffen|to meet; das Treffen — meeting
treffer|der Treffer — hit, match
treppenhaus|das Treppenhaus — stairwell
trick|der Trick — trick
trotzdem|anyway, nevertheless
tue|do; I do (tun)
tust|you do (tun)
tücher|die Tücher — cloths (das Tuch)
tür|die Tür — door
typisch|typical
uhrzeit|die Uhrzeit — time (on the clock)
um|at (time); around; um … zu = in order to
und|and
unerträglich|unbearable
ungeduldig|impatient
unmöglich|impossible
unprofessionell|unprofessional
uns|us
unsere|our
unter|under; among
unterschreiben|to sign
unterschrieben|signed (unterschreiben)
unterwegs|on the way, out
unverschämt|outrageous, cheeky
verdammt|damn(ed)
vergesse|forget; I forget (vergessen)
vergessen|to forget; forgotten
verkauft|sold (verkaufen)
verlangen|to ask for, demand
verlobte|die Verlobte — fiancée
verlobter|der Verlobte — fiancé
verlobungsvertrag|der Verlobungsvertrag — engagement contract
verloren|lost (verlieren)
verlässt|leaves (verlassen)
vermisst|miss(es) (vermissen)
vernaschen|to seduce (playful; lit. to nibble up)
vernünftig|sensible
verpasster|missed (ein verpasster Anruf)
verpiss|verpiss dich — piss off (vulgar)
verschlossene|locked
versehen|aus Versehen — by mistake
versicherungen|die Versicherungen — insurance
version|die Version — version
verspätung|die Verspätung — delay
verstanden|understood (verstehen)
versteh|understand (casual: versteh ich nicht)
vertrag|der Vertrag — contract
verträge|die Verträge — contracts
verwirrter|confused
verzeihung|die Verzeihung — forgiveness; Verzeihung! = excuse me
viel|much, a lot
vielleicht|maybe
vier|four
viermal|four times
vogel|der Vogel — bird
voll|full; totally (slang)
von|from; of; by
vor|before; in front of; ago
vorhin|earlier, a moment ago
vorlese|read aloud (vorlesen: wenn ich ihn vorlese)
vorsicht|die Vorsicht — caution; Vorsicht! = careful!
vorstellung|die Vorstellung — performance, show; introduction
wach|awake
wahrheit|die Wahrheit — truth
walzer|der Walzer — waltz
wand|die Wand — wall
war|was (sein)
waren|were (sein)
warst|you were (sein)
wartet|waits (warten)
warum|why
was|what
wasser|das Wasser — water
weg|away, gone; der Weg — way, path
weigere|refuse (ich weigere mich = I refuse)
weil|because
weiter|further; keep (doing): lies weiter = keep reading
weiß|know (wissen: ich weiß); white
weißt|you know (wissen)
welche|which
welcher|which
wenigstens|at least
wenn|if; when
wer|who
wette|bet; I bet (wetten)
wichtiges|something important
wie|how; like, as
wieder|again
wiederhole|repeat; I repeat (wiederholen)
will|want (wollen: ich will — not “will”!)
willst|you want (wollen)
wir|we
wird|becomes; will (werden)
wirklich|really
wissen|to know (a fact)
wo|where
woche|die Woche — week
wochen|die Wochen — weeks
woher|where from; woher kennen Sie … = how do you know …
wohin|where to
wohnungstausch|der Wohnungstausch — flat swap
wollen|to want
wollte|wanted (wollen)
wort|das Wort — word
worüber|about what
wunderbar|wonderful
wusste|knew (wissen)
während|while, during
wäre|would be (sein)
würde|would (werden)
zehn|ten
zeit|die Zeit — time
zettel|der Zettel — note, slip of paper
zeugin|die Zeugin — witness (woman)
zimmer|das Zimmer — room
zu|to; too; closed
zuerst|first
zufällig|by chance
zuhört|listens (zuhören)
zum|to the (zu + dem)
zurück|back
zurückgegeben|given back (zurückgeben)
zurückzulegen|to put back; to cover (a distance)
zusammen|together
zwanzig|twenty
zwei|two
zweihundertsechsunddreißig|two hundred and thirty-six
zweihundertsechzig|two hundred and sixty
zweihundertzwölf|two hundred and twelve
zweisprachig|bilingual
zweite|second
älter|older
über|over; about
überfällig|overdue
überlege|think it over; I’m considering (überlegen)
überlegt|considered (überlegen)
übersetzerin|die Übersetzerin — translator (woman)
überzeug|convince (du-command)
überzeugen|to convince
überzeugend|convincing
axel|Axel (name)
yira|Yira (name)
yiras|Yira’s
lena|Lena (name)
vanessa|Vanessa (name)
ingrid|Ingrid (name)
torben|Torben (name)
pawlak|Pawlak (surname)
könig|König — surname; der König — king
berlin|Berlin
leipzig|Leipzig
wien|Vienna
münchen|Munich
rhein|der Rhein — the Rhine
apollo|Apollo (theatre name)
hamburg|Hamburg
dresden|Dresden
prag|Prague
charmant|charming
hundertdreißig|a hundred and thirty
reaktion|die Reaktion — reaction
straßen|die Straßen — streets (die Straße)
karen|Karen (name)
hey|hey
winter|der Winter — winter
sommer|der Sommer — summer
kaufen|to buy
neu|new
träum|dream (du-command: träum was Schönes = sweet dreams)
schönes|something nice (was Schönes)
total|totally, completely
wann|when (question)
vermisse|miss; I miss (vermissen)
beweis|prove (du-command); der Beweis — proof
zwing|force (du-command: zwingen)
gern|gladly; Gern geschehen = you’re welcome; das hättest du gern = you wish
netter|nice (ein netter Versuch)
versuch|der Versuch — try, attempt
unglaublich|unbelievable
kalt|cold (mir ist kalt = I’m cold)
hunger|der Hunger — hunger (Hunger haben = to be hungry)
langweilig|boring (mir ist langweilig = I’m bored)
eifersüchtig|jealous
tut|does (tun); tut mir leid = I’m sorry
leid|tut mir leid = I’m sorry
danke|thanks
geschehen|happened; gern geschehen = you’re welcome
man|one, you (people in general)
korrigier|correct (du-command: korrigieren)
später|later
gleich|right away, in a moment; same
arbeit|die Arbeit — work
warte|wait; I wait (warten)
beeil|beeil dich — hurry up (sich beeilen)
bald|soon (bis bald = see you soon)
früh|early
arbeiten|to work
geh|go (du-command); casual ich geh = I go
küss|kiss (du-command: küssen)
fest|tight, firm (halt mich fest = hold me tight)
küssen|to kiss
gefällt|pleases (gefallen: das gefällt mir = I like that)
lustig|funny
romantisch|romantic
rotwerden|das Rotwerden — blushing
glücklich|happy
vertraue|trust; I trust (vertrauen)
vertraust|you trust (vertrauen)
spaß|der Spaß — fun; ich mach nur Spaß = I’m only joking
egal|doesn’t matter; ist mir egal = I don’t care
ruhe|die Ruhe — peace, quiet (lass mich in Ruhe = leave me alone)
brauch|need (casual: ich brauch)
moment|der Moment — moment
ausgehen|to go out
film|der Film — film, movie
schauen|to watch, look
absicht|die Absicht — intention; das war Absicht = that was on purpose
hoffnungen|die Hoffnungen — hopes (mach dir keine Hoffnungen = don’t get any ideas)
überrasch|surprise (du-command: überraschen)
zeig|show (du-command: zeigen); zeig’s mir = show me
trau|trau dich — I dare you (sich trauen)
geburtstag|der Geburtstag — birthday
glück|das Glück — luck; happiness
pass|pass auf dich auf — take care (aufpassen)
betrunken|drunk
abholen|to pick up (someone)
rate|guess (raten: rate mal = have a guess)
roast|der Roast — roast (loanword from English)
why|“Why?” — the app’s explanation button
`;
  const D = GL.D = {};
  RAW.trim().split('\n').forEach((l) => { const i = l.indexOf('|'); if (i > 0) D[l.slice(0, i)] = l.slice(i + 1); });

  const norm = (w) => String(w || '').toLowerCase().replace(/[’']/g, '’').replace(/^[^\p{L}]+|[^\p{L}’]+$/gu, '');
  const CONTR = { '’s': 'es', 'geht’s': 'geht es', 'gibt’s': 'gibt es', 'schick’s': 'schick es', 'wie’s': 'wie es', 'hab’s': 'habe es' };
  const ENDINGS = ['en', 'em', 'er', 'es', 'st', 'e', 'n', 's', 't'];

  /** Look a word up: exact, Lab noun list, contractions, endings, ge- participles, then compounds. */
  GL.lookup = function (word) {
    let w = norm(word); if (!w) return null;
    if (D[w]) return { word: w, en: D[w] };
    if (/’s$/.test(w)) { const base = w.slice(0, -2); const r = GL.lookup(base); if (r) return { word: w, en: r.en + ' + ’s = es (it)' }; }
    if (CONTR[w]) return { word: w, en: '= ' + CONTR[w] };
    const n = MC.G && MC.G.noun && MC.G.noun(w); if (n) return { word: w, en: n.art + ' ' + n.noun + ' — ' + n.en };
    for (const e of ENDINGS) { if (w.length - e.length >= 3 && w.endsWith(e)) { const b = w.slice(0, -e.length); if (D[b]) return { word: w, en: D[b], note: 'form of “' + b + '”' }; if (D[b + 'en']) return { word: w, en: D[b + 'en'], note: 'form of “' + b + 'en”' }; } }
    if (D[w + 'en']) return { word: w, en: D[w + 'en'], note: 'form of “' + w + 'en”' };
    if (/^ge.{3,}t$/.test(w)) { const stem = w.slice(2, -1); if (D[stem + 'en']) return { word: w, en: D[stem + 'en'].replace(/^to /, '') + ' (past participle)', note: 'from “' + stem + 'en”' }; }
    // compound: longest known tail, with a known head (allowing linking -s-)
    for (let i = 1; i < w.length - 2; i++) {
      const head = w.slice(0, i), tail = w.slice(i);
      const tailHit = D[tail] || (MC.G && MC.G.noun && MC.G.noun(tail) && (MC.G.noun(tail).art + ' ' + MC.G.noun(tail).noun + ' — ' + MC.G.noun(tail).en));
      if (!tailHit || tail.length < 3) continue;
      const h = D[head] || (head.endsWith('s') && D[head.slice(0, -1)]) || D[head + 'en'] || D[head + 'e'];
      if (h) return { word: w, en: tailHit.replace(/^(der|die|das) \S+ — /, '') + ' (compound)', parts: [[head, h], [tail, tailHit]] };
    }
    return null;
  };
})(typeof window !== 'undefined' ? window : globalThis);
