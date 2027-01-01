// Os textos legais em inglês e espanhol (o português, em legal.js, é a versão de referência).
export default {
  en: {
    responsavelDados: 'Data controller', responsavel: 'Responsible', vendedor: 'Seller',
    privacidade: [
      `<p>You need an account to play. We store your email, player name, avatar, date of birth (to confirm you are 13 or older and only show adult content to over-18s), your encrypted password (never as plain text), coins, items, purchases, number of games and wins, level and achievements, market listings and trade offers, the last day and time you used the app, your privacy choices, the language you use the app in, your progress in Full Van (level and stars, which your friends see in the ranking) and a log of the games you open and finish, with day and time, so the administrator understands what gets used. We also count, without names, how many visits, rounds and purchases there are per day: your phone stores the date of your last visit so the same person isn’t counted twice, without telling us who you are. Your account also records which Jogatana messages you read and which offers you received. The administrator can see account data to give support and stop abuse, and can block or delete accounts.</p>`,
      `<p>Full Van has a world and a country leaderboard: players see your player name, the avatar and frame you are using, country, level and stars. The country comes from your phone's language (we don't use your location) and you can change it. You can stop appearing from the leaderboard screen itself. There is also a weekly ranking, with the levels you have cleared since Monday. From your Full Van progress we keep in your account the levels and stars, how many vans you have filled and which levels you got stuck on, for your achievements and to adjust levels that are too hard.</p>`,
      `<p>In Full Van you can play with friends. In a race, whoever joins the same room sees your player name, avatar, frame, progress and time; the room is deleted after a short while without use. A challenge link carries the level, the time and your player code: whoever opens it, even without an account, sees your name, avatar and frame.</p>`,
      `<p>In the market and in trades, other players see your player name and the item. Your friends in the app see your name, avatar, level, whether you are online and your inventory (you can turn the last two off under “Privacy and notifications”). Your friends also see which game you are in (this can be turned off too), and they are told when you decline their invite. People in the same room as you can send you a friend request; only someone you accept, or who joins through your link, becomes your friend (and you, through the link of whoever invited you). In rooms with several phones, names, drawings, answers, chat messages and the decks you created (if you are the host) go through our server so others can see them, and disappear with the room.</p>`,
      `<p>You can report and block other people. We store who you blocked and the reports (who reported, the reason, the date and, in rooms, the last messages of the reported person) so the person in charge can handle them. A filter hides swear words in what is written for others.</p>`,
      `<p>When the app fails, we store the error, the screen where it happened and the type of phone and browser, without your name or account, so we can fix it.</p>`,
      `<p>So you can get back into a room you left by accident, your phone keeps its code for 30 minutes.</p>`,
      `<p>If you send a suggestion, we keep what you wrote, with your name and email, until it is archived or until you delete your account. Only the person in charge reads it.</p>`,
      `<p>If you turn on notifications, we store the address your phone gives us to receive them; they travel, encrypted, through the phone’s notification service (Google, Apple, Mozilla or Microsoft). You can turn them off at any time.</p>`,
      `<p>Your email is used to sign in, activate the account, recover your password and send notices about the account and purchases; we don’t send advertising. We don’t sell or share this data. Payments are made through Stripe: we never see your card.</p>`,
      `<p>The data and the server are on Supabase (European Union) and the website on Hostinger.</p>`,
      `<p>We keep this data while the account exists. You can delete your account in your profile at any time. So nothing is lost in a failure, we make backups: a deleted account may remain in them for up to 14 days (longer in copies kept by the person in charge, used only to restore the service).</p>`,
      `<p>You have the right to access, correct, delete and receive your data, and to object to its use: contact us at the address above. You can also complain to the Portuguese data protection authority, <a href="https://www.cnpd.pt" target="_blank" rel="noopener">CNPD</a>.</p>`,
    ],
    morada: `<p>If you buy a physical product, Stripe collects your name and address so we can send it. We record the product, amount, date and order status on your account.</p>`,
    regras: [
      `<p><b>Community rules.</b> Each person uses their own account. There is zero tolerance for insults, harassment, threats, hate speech, sexual content involving minors or other offensive content, whether in names, chat, drawings, answers or created decks.</p>`,
      `<p>Everyone is responsible for what they write and draw. You can report and block anyone; we review reports within 24 hours and may delete content, change a name or close the account of anyone who breaks the rules, with no right to a refund.</p>`,
      `<p>You must be 13 or older to create an account.</p>`,
    ],
    vendas: [
      `<p>Packs are digital content (appearance and word categories), with a fixed price in euros, VAT included. They give no advantage in the game and cannot be turned into money.</p>`,
      `<p>The Everything Pack includes the content available in the game on the date of purchase. It does not guarantee future updates: new packs and expansions are sold separately, and owners of the Everything Pack get expansions at half price.</p>`,
      `<p>They are delivered to your account right after payment. By buying you ask for this immediate delivery and acknowledge that you lose the 14-day right of withdrawal. If something doesn’t arrive or doesn’t work, contact the seller.</p>`,
      `<p>Under-18s may only buy with their guardian’s permission.</p>`,
    ],
    gerais: [
      `<p>Boxes and coins are earned by playing. They cannot be bought or sold and are worth no money. The market and trades only use coins and items from boxes; selling them for money is forbidden, and we may close accounts that do so or that use fake accounts to pile up items.</p><p>In the Shop, coins can also be exchanged for a deck or for a Carrinha Cheia power-up. What you exchange for coins cannot be sold, moved to another account or refunded.</p>`,
      `<p>Portuguese law applies. You can complain in the <a href="https://www.livroreclamacoes.pt" target="_blank" rel="noopener">electronic complaints book</a> or turn to a consumer dispute resolution body (list at <a href="https://www.consumidor.gov.pt" target="_blank" rel="noopener">consumidor.gov.pt</a>).</p>`,
    ],
    fisicos: [
      `<p><b>Physical products.</b> The price (with VAT) and shipping are shown before you pay. For now we only ship to Portugal. You can cancel up to 14 days after receiving the product: tell us, send it back (you pay return shipping) and we refund you. Products carry the 3-year legal warranty.</p>`,
      `<p>Codes that come with products can be used only once and are worth no money.</p>`,
    ],
  },
  es: {
    responsavelDados: 'Responsable de los datos', responsavel: 'Responsable', vendedor: 'Vendedor',
    privacidade: [
      `<p>Para jugar necesitas una cuenta. Guardamos tu correo, nombre de jugador, muñeco, fecha de nacimiento (para confirmar que tienes 13 años o más y mostrar contenido para adultos solo a mayores de 18), la contraseña cifrada (nunca en texto), monedas, objetos, compras, número de partidas y victorias, nivel y logros, anuncios y propuestas de intercambio, el último día y hora en que usaste la aplicación, tus opciones de privacidad, el idioma en el que usas la aplicación, tu progreso en Furgo Llena (nivel y estrellas, que tus amigos ven en la clasificación) y un registro de los juegos que abres y terminas, con día y hora, para que el administrador sepa qué se usa. También contamos, sin nombres, cuántas visitas, rondas y compras hay al día: tu móvil guarda la fecha de la última visita para no contar dos veces a la misma persona, sin decirnos quién eres. En tu cuenta queda además qué mensajes de Jogatana has leído y qué ofertas has recibido. El administrador puede ver los datos de las cuentas para dar soporte y frenar abusos, y puede bloquear o eliminar cuentas.</p>`,
      `<p>Furgo Llena tiene una clasificación mundial y por país: quienes juegan ven tu nombre de jugador, el muñeco y el marco que usas, país, nivel y estrellas. El país se deduce del idioma de tu móvil (no usamos tu ubicación) y puedes cambiarlo. Puedes dejar de aparecer desde la propia pantalla de la clasificación. También hay una clasificación semanal, con los niveles que has superado desde el lunes. De tu progreso en Furgo Llena guardamos en la cuenta los niveles y las estrellas, cuántas furgos has llenado y en qué niveles te has atascado, para tus logros y para ajustar los niveles demasiado difíciles.</p>`,
      `<p>En Furgo Llena puedes jugar con amigos. En una carrera, quien entra en la misma sala ve tu nombre de jugador, el muñeco, el marco, tu avance y tu tiempo; la sala se borra al cabo de poco tiempo sin uso. Un enlace de reto lleva el nivel, el tiempo y tu código de jugador: quien lo abra, incluso sin cuenta, ve tu nombre, el muñeco y el marco.</p>`,
      `<p>En el mercado y en los intercambios, los demás jugadores ven tu nombre de jugador y el objeto. Tus amigos en la aplicación ven tu nombre, el muñeco, el nivel, si estás conectado y tu inventario (estas dos cosas puedes desactivarlas en «Privacidad y notificaciones»). Tus amigos ven también en qué juego estás (esto también se puede desactivar), y se les avisa cuando rechazas su invitación. Quien juega en la misma sala que tú puede enviarte una solicitud de amistad; solo se hace amigo tuyo quien tú aceptes o quien entre por tu enlace (y tú por el enlace de quien te invitó). En las salas con varios móviles, el nombre, los dibujos, las respuestas, lo que escribes en el chat y los mazos que has creado (si eres el anfitrión) pasan por nuestro servidor para que los demás los vean, y desaparecen con la sala.</p>`,
      `<p>Puedes denunciar y bloquear a otras personas. Guardamos a quién has bloqueado y las denuncias (quién denunció, el motivo, la fecha y, en las salas, los últimos mensajes de la persona denunciada) para que el responsable pueda tratarlas. Un filtro oculta palabrotas en lo que se escribe para los demás.</p>`,
      `<p>Cuando la aplicación falla, guardamos el error, la pantalla donde ocurrió y el tipo de móvil y navegador, sin tu nombre ni tu cuenta, para poder corregirlo.</p>`,
      `<p>Para que puedas volver a una sala de la que saliste sin querer, tu móvil guarda su código durante 30 minutos.</p>`,
      `<p>Si envías una sugerencia, guardamos lo que escribiste, con tu nombre y correo, hasta que se archive o hasta que elimines la cuenta. Solo la lee el responsable.</p>`,
      `<p>Si activas las notificaciones, guardamos la dirección que tu móvil nos da para recibirlas; pasan, cifradas, por el servicio de notificaciones del móvil (Google, Apple, Mozilla o Microsoft). Puedes desactivarlas cuando quieras.</p>`,
      `<p>El correo sirve para entrar, activar la cuenta, recuperar la contraseña y enviar avisos sobre la cuenta y las compras; no enviamos publicidad. No vendemos ni compartimos estos datos. Los pagos se hacen en Stripe: nunca vemos tu tarjeta.</p>`,
      `<p>Los datos y el servidor están en Supabase (Unión Europea) y la web en Hostinger.</p>`,
      `<p>Guardamos estos datos mientras exista la cuenta. Puedes eliminarla en tu perfil en cualquier momento. Para no perder nada en una avería hacemos copias de seguridad: una cuenta eliminada puede quedar en ellas hasta 14 días (más en las copias que guarda el responsable, que solo sirven para recuperar el servicio).</p>`,
      `<p>Tienes derecho a acceder, corregir, eliminar y recibir tus datos, y a oponerte a su uso: escríbenos al contacto de arriba. También puedes reclamar ante la autoridad portuguesa de protección de datos, la <a href="https://www.cnpd.pt" target="_blank" rel="noopener">CNPD</a>.</p>`,
    ],
    morada: `<p>Si compras un producto físico, Stripe recoge tu nombre y dirección para poder enviarlo. Guardamos en tu cuenta el producto, el importe, la fecha y el estado del pedido.</p>`,
    regras: [
      `<p><b>Normas de la comunidad.</b> Cada persona usa su cuenta. No hay ninguna tolerancia con insultos, acoso, amenazas, discursos de odio, contenido sexual que involucre a menores u otro contenido ofensivo, ya sea en nombres, chat, dibujos, respuestas o mazos creados.</p>`,
      `<p>Cada uno es responsable de lo que escribe y dibuja. Puedes denunciar y bloquear a cualquiera; revisamos las denuncias en menos de 24 horas y podemos borrar el contenido, cambiar el nombre o cerrar la cuenta de quien no cumpla, sin derecho a reembolso.</p>`,
      `<p>Para crear una cuenta hay que tener 13 años o más.</p>`,
    ],
    vendas: [
      `<p>Los packs son contenido digital (apariencia y categorías de palabras), con precio fijo en euros e IVA incluido. No dan ventaja en el juego y no se pueden convertir en dinero.</p>`,
      `<p>El Pack Todo incluye el contenido que existe en el juego en la fecha de compra. No garantiza actualizaciones futuras: los nuevos packs y expansiones se venden aparte, y quien tiene el Pack Todo compra las expansiones a mitad de precio.</p>`,
      `<p>Se entregan en tu cuenta justo después del pago. Al comprar pides esa entrega inmediata y reconoces que pierdes el derecho de desistimiento de 14 días. Si algo no llega o no funciona, contacta con el vendedor.</p>`,
      `<p>Los menores de 18 años solo pueden comprar con permiso de su tutor.</p>`,
    ],
    gerais: [
      `<p>Las cajas y las monedas se ganan jugando. No se compran, no se venden y no valen dinero. En el mercado y en los intercambios solo se usan monedas y objetos salidos de las cajas; está prohibido venderlos por dinero, y podemos cerrar las cuentas que lo hagan o que usen cuentas falsas para acumular objetos.</p><p>En la Tienda, las monedas también se pueden cambiar por una baraja o por una ayuda de Carrinha Cheia. Lo que se cambia por monedas no se vende, no se pasa a otra cuenta y no se reembolsa.</p>`,
      `<p>Se aplica la ley portuguesa. Puedes reclamar en el <a href="https://www.livroreclamacoes.pt" target="_blank" rel="noopener">libro de reclamaciones electrónico</a> o acudir a una entidad de resolución de litigios de consumo (lista en <a href="https://www.consumidor.gov.pt" target="_blank" rel="noopener">consumidor.gov.pt</a>).</p>`,
    ],
    fisicos: [
      `<p><b>Productos físicos.</b> El precio (con IVA) y los gastos de envío se muestran antes de pagar. Por ahora solo enviamos a Portugal. Puedes desistir hasta 14 días después de recibir el producto: avísanos, devuélvelo (el envío de vuelta corre de tu cuenta) y te reembolsamos. Los productos tienen la garantía legal de 3 años.</p>`,
      `<p>Los códigos que vienen con los productos se usan una sola vez y no valen dinero.</p>`,
    ],
  },
};
