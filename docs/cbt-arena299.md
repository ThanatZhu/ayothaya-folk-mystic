# December CBT arena

Server 1 counts completed matchmaking rounds from 4 December 2026 at 20:00 Bangkok time up to, and excluding, 3 January 2027 at 20:00. A staff or tester exclusion removes the bout for both sides. The season counts one bout per account pair per Thai day and ten bouts per account per Thai day. Victory grants three points and a draw grants one. Eligibility requires ten counted matches and five different opponents.

The CBT arena tab reads GET /cbt-arena. The public response contains display names and scores. Queue combat uses the existing arena entrance. The weekly tournament remains independent.

After closing, review GET /admin/cbt-arena using the existing verified admin session. Resolve any prize tie on points, wins and distinct opponents with a playoff. Record tied account keys in finishing order. POST /admin/cbt-arena with JSON containing confirm set to cbt-arena-dec26 and playoff set to that ordered array, or an empty array when no playoff is required. The first successful settlement fixes the top nine. Repeating it returns the same result.

Winning accounts receive a private reward letter on their next server 1 character login. The authority writes the mailbox and consumes the account ticket in one Firestore transaction. A full mailbox leaves the ticket pending. The player can make room and reconnect. The mailbox claim uses the normal checked inventory and wallet save.
