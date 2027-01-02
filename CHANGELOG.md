# Changelog

What each release changed for you, newest first. Each line is a commit's summary, linked to its full description and diff.

## 1.0.19 - 2027-01-02

### Fixes

- Take `s.r.l`, `s.p.a` or `b.v` in lowercase behind a company's name in `BLOCK_COMPANIES`, as in `Example Hosting, s.r.l`. It was refused as a wrong setting, and then every visitor got in ([`a000213`](https://github.com/internetdata/fastly-plugin/commit/a0002139b83d8950345cbfd29172fe92b51b2db3))
- Check the visitor at more spellings of a path out of `/assets`, such as `/assets/img..%E9/admin` and `/assets/img..%00x` ([`1effc85`](https://github.com/internetdata/fastly-plugin/commit/1effc859b3ad83511c34ecbfa99e687205537d82))

## 1.0.18 - 2027-01-02

### Fixes

- Check the visitor at a path such as `/assets../admin` when `/assets` is allowed. A server that puts a folder in the prefix's place could open a folder beside it with no check ([`f689865`](https://github.com/internetdata/fastly-plugin/commit/f68986578a33912be173afb835bb26c0580072b4), [`c102e7a`](https://github.com/internetdata/fastly-plugin/commit/c102e7a3db0305b83d33ae1ce9b234e4a5004eb8))
- After an allowed prefix that ends in a dot, check the visitor where a server could stop reading the path behind a space or a stray byte too ([`f689865`](https://github.com/internetdata/fastly-plugin/commit/f68986578a33912be173afb835bb26c0580072b4))

## 1.0.17 - 2027-01-01

### Fixes

- Check the visitor when an allowed prefix ends in a dot and the server can stop reading the path there. ([`f562193`](https://github.com/internetdata/fastly-plugin/commit/f562193b4971b67c412be56d74b5c176b00da15d))
- File names that start with a dot and a space still match, even with a percent sign in the name ([`396c4bd`](https://github.com/internetdata/fastly-plugin/commit/396c4bd21a894c74b3c65243a1ffd568b8bbe1ad))

## 1.0.16 - 2026-12-31

### Fixes

- Check visitors when the server can strip an allowed prefix using `X-Script-Name` ([`7e90dd9`](https://github.com/internetdata/fastly-plugin/commit/7e90dd9f9e2c2e3eb3d90bbdf4b08a8a42eb2d94))
- Check the last part of an allowed prefix for a dot even when it is encoded, without looking up ordinary files deeper in that folder ([`7e90dd9`](https://github.com/internetdata/fastly-plugin/commit/7e90dd9f9e2c2e3eb3d90bbdf4b08a8a42eb2d94))

## 1.0.15 - 2026-12-31

### Fixes

- Check the visitor when a header can send a request for an allowed path to a different page. An address you allowed still gets through ([`9789853`](https://github.com/internetdata/fastly-plugin/commit/9789853caf7190a30a2e430f3f28e7c8f924c5f8))
- Check more paths that can leave an allowed directory and leave file names with a dot beside an emoji alone ([`9789853`](https://github.com/internetdata/fastly-plugin/commit/9789853caf7190a30a2e430f3f28e7c8f924c5f8))

## 1.0.14 - 2026-12-31

### Fixes

- Look up more paths that can step out of `ALLOW_PATHS`, such as `/webhooks/.%C2.%E9admin` and `/webhooks/%c0%ae%c0%ae%c0%c0admin` ([`8ea93d6`](https://github.com/internetdata/fastly-plugin/commit/8ea93d6c4464b15ebd588748b32533ac6d25bdd1), [`7227607`](https://github.com/internetdata/fastly-plugin/commit/722760706c2c86b9f41c0508b34670093b06900d))
- Leave names such as `%8A.%8A.%8Akoda.pdf` alone under `ALLOW_PATHS`, where every initial is an accent in an old encoding ([`8ea93d6`](https://github.com/internetdata/fastly-plugin/commit/8ea93d6c4464b15ebd588748b32533ac6d25bdd1))

## 1.0.13 - 2026-12-30

### Fixes

- Check a visitor whose path under `ALLOW_PATHS` is more than some 100,000 characters long. The check failed on one, so whoever sent it got in ([`b659c43`](https://github.com/internetdata/fastly-plugin/commit/b659c43d113f3e48575fa7e6f941786339632695))
- Look up more paths that can step out of `ALLOW_PATHS`, such as `/webhooks/%u00c0%ud841%u00ae%u00c0%ud841%u00ae/admin`, and `/files/..%00x` where the allowed path is `/files/.` ([`b659c43`](https://github.com/internetdata/fastly-plugin/commit/b659c43d113f3e48575fa7e6f941786339632695), [`65120e8`](https://github.com/internetdata/fastly-plugin/commit/65120e8a26b7fab7d8a411f0e6e2d3bae98bb7ac))
- Leave names such as `%C9.%C9.%C9tude.pdf` alone under `ALLOW_PATHS`, where every initial is an accent in an old encoding ([`b659c43`](https://github.com/internetdata/fastly-plugin/commit/b659c43d113f3e48575fa7e6f941786339632695))
- Stop saying to write the `@` in an `INTERNETDATA_BASE_URL` as `%40`. Where a password holds a slash, that sent your key to another host ([`b659c43`](https://github.com/internetdata/fastly-plugin/commit/b659c43d113f3e48575fa7e6f941786339632695))
- Take the InternetData library's 3.11.0, which recognizes more crawlers. It refuses every `INTERNETDATA_BASE_URL` with an `@` past its host, so one with an `@` in its path is a wrong setting now ([`b659c43`](https://github.com/internetdata/fastly-plugin/commit/b659c43d113f3e48575fa7e6f941786339632695))

## 1.0.12 - 2026-12-29

### Fixes

- Read any path under `ALLOW_PATHS` in milliseconds. One request with a crafted path could keep the service busy until the platform stopped it ([`58ce9fa`](https://github.com/internetdata/fastly-plugin/commit/58ce9faa98364153d23b1e35110fec2713482be9), [`5ec5500`](https://github.com/internetdata/fastly-plugin/commit/5ec55000bb0c20de09f07f6886e857be8ffd561f))
- Look up a path that steps out of `ALLOW_PATHS` and holds a letter past ASCII, such as `/webhooks/%C3%A9/..%2F..%2Fadmin`. Fastly's runtime failed on the letter, and the visitor was let through, with `FAIL_CLOSED` set too ([`58ce9fa`](https://github.com/internetdata/fastly-plugin/commit/58ce9faa98364153d23b1e35110fec2713482be9))
- Leave long ordinary paths alone under `ALLOW_PATHS`. One past 4096 characters was looked up, such as a signed token, and its visitor could be refused ([`58ce9fa`](https://github.com/internetdata/fastly-plugin/commit/58ce9faa98364153d23b1e35110fec2713482be9), [`5ec5500`](https://github.com/internetdata/fastly-plugin/commit/5ec55000bb0c20de09f07f6886e857be8ffd561f))
- Look up more paths that can step out of `ALLOW_PATHS`, such as `/webhooks/%c0%c0%ae%c0%c0%ae/admin` ([`58ce9fa`](https://github.com/internetdata/fastly-plugin/commit/58ce9faa98364153d23b1e35110fec2713482be9), [`5ec5500`](https://github.com/internetdata/fastly-plugin/commit/5ec55000bb0c20de09f07f6886e857be8ffd561f))
- Take an `INTERNETDATA_BASE_URL` with an `@` in its path wherever the InternetData library takes it. 1.0.11 called every one a wrong setting, and then checked nobody ([`5ec5500`](https://github.com/internetdata/fastly-plugin/commit/5ec55000bb0c20de09f07f6886e857be8ffd561f))
- Take `s.as, example.com; example.net` in `BLOCK_COMPANIES` as the three domains it names ([`5ec5500`](https://github.com/internetdata/fastly-plugin/commit/5ec55000bb0c20de09f07f6886e857be8ffd561f))

## 1.0.11 - 2026-12-29

### Fixes

- Leave ordinary file names alone under `ALLOW_PATHS`. One with a full-width sign, a percent sign or an accent in an old encoding, such as `50％.pdf`, was looked up, and its visitor could be refused ([`701f232`](https://github.com/internetdata/fastly-plugin/commit/701f232595e5de658766160687fc570d31490628), [`8eb7458`](https://github.com/internetdata/fastly-plugin/commit/8eb745888858bb20acaf2f154e9bee6ed0b70d2c), [`5d5336c`](https://github.com/internetdata/fastly-plugin/commit/5d5336cd63a43c3aa211219f1f607b2c6fc9a768))
- Look up more paths that can step out of `ALLOW_PATHS`, such as `/webhooks/%ef%b8%b0/admin`, and any that is too long or too tangled to read through ([`701f232`](https://github.com/internetdata/fastly-plugin/commit/701f232595e5de658766160687fc570d31490628), [`8eb7458`](https://github.com/internetdata/fastly-plugin/commit/8eb745888858bb20acaf2f154e9bee6ed0b70d2c), [`5d5336c`](https://github.com/internetdata/fastly-plugin/commit/5d5336cd63a43c3aa211219f1f607b2c6fc9a768))
- Name an `INTERNETDATA_BASE_URL` with an `@` in its path as a wrong setting. The InternetData library refuses one from this version on, and every visitor would have been let through ([`8eb7458`](https://github.com/internetdata/fastly-plugin/commit/8eb745888858bb20acaf2f154e9bee6ed0b70d2c))
- Take `Example.com, S.R.L;` as one company in `BLOCK_COMPANIES`, as the semicolon after it says ([`8eb7458`](https://github.com/internetdata/fastly-plugin/commit/8eb745888858bb20acaf2f154e9bee6ed0b70d2c), [`5d5336c`](https://github.com/internetdata/fastly-plugin/commit/5d5336cd63a43c3aa211219f1f607b2c6fc9a768))
- Take the InternetData library's 3.10.1, which recognizes three more crawlers ([`701f232`](https://github.com/internetdata/fastly-plugin/commit/701f232595e5de658766160687fc570d31490628))

## 1.0.10 - 2026-12-28

### Fixes

- Look up more paths that can step out of `ALLOW_PATHS`: ones with a dot or slash encoded twice in part (`/webhooks/..%e0%2580%25afadmin`), in broken UTF-8, or written as a look-alike such as the full-width dot. A visitor you refuse could get in with one on a server that still takes it for one ([`0638630`](https://github.com/internetdata/fastly-plugin/commit/06386308318834049600b8ca2f536d5857fbb168), [`19bae50`](https://github.com/internetdata/fastly-plugin/commit/19bae504b392fadd340675faebf1a6c0eb6416d0), [`5428423`](https://github.com/internetdata/fastly-plugin/commit/5428423964d0738fc46a9ba833800a0f83404b2c))
- Take a domain and a legal form with dots, such as `Example.com, S.R.L`, in `BLOCK_COMPANIES` again. It switched every check off since the last release ([`19bae50`](https://github.com/internetdata/fastly-plugin/commit/19bae504b392fadd340675faebf1a6c0eb6416d0), [`5428423`](https://github.com/internetdata/fastly-plugin/commit/5428423964d0738fc46a9ba833800a0f83404b2c))
- Leave `INTERNETDATA_BASE_URL` out of the log when an address with a zone, such as `fe80::1%x`, is answered as a bad request. A visitor can write one where the app runs off its platform ([`0638630`](https://github.com/internetdata/fastly-plugin/commit/06386308318834049600b8ca2f536d5857fbb168))

## 1.0.9 - 2026-12-28

### Fixes

- Look up every path that can step out of `ALLOW_PATHS`, whatever is written between or in place of its dots. `/webhooks/..%20x`, `/webhooks/%2%00e%2%00e%00x` and `/webhooks/%c0%ae%c0%ae/admin` got past, so a visitor you refuse could get in that way ([`4a79ed2`](https://github.com/internetdata/fastly-plugin/commit/4a79ed253f9f366e4c00af78b536f8c3d128b41f), [`850658b`](https://github.com/internetdata/fastly-plugin/commit/850658b4001b76006736156b6902fa69517fcbd5))
- Rest the lookups for half a minute when a gateway answers three in a row with a refusal page of its own. Each visitor waited for one ([`4a79ed2`](https://github.com/internetdata/fastly-plugin/commit/4a79ed253f9f366e4c00af78b536f8c3d128b41f))
- Say in the log when every lookup is answered as a bad request, as with a wrong `INTERNETDATA_BASE_URL`. Nobody was checked and nothing said so ([`850658b`](https://github.com/internetdata/fastly-plugin/commit/850658b4001b76006736156b6902fa69517fcbd5))
- Take a company that ends in a legal form with dots, such as `Example Hosting, S.R.L`, in `BLOCK_COMPANIES`. It switched every check off ([`850658b`](https://github.com/internetdata/fastly-plugin/commit/850658b4001b76006736156b6902fa69517fcbd5))
- README: go by the `X-InternetData` header to see that a setting is wrong, since `fastly log-tail` can stay empty on a live service ([`4a79ed2`](https://github.com/internetdata/fastly-plugin/commit/4a79ed253f9f366e4c00af78b536f8c3d128b41f))

## 1.0.8 - 2026-12-28

### Fixes

- Look up a path that steps out of `ALLOW_PATHS` in front of a `%00`, such as `/webhooks/..%00x`. A server that stops reading there takes it for `/`, and it was taken for one under `/webhooks/` ([`93068a1`](https://github.com/internetdata/fastly-plugin/commit/93068a1df2596b3a91bd506c5d942aceb72226f6), [`a4aae25`](https://github.com/internetdata/fastly-plugin/commit/a4aae255195565bb8b2970c675bb572be2d65ada))
- Cut a name in the `X-InternetData` header only where leaving out the rest isn't enough, and never in the middle of a character. PHP refused the whole header over half of one ([`93068a1`](https://github.com/internetdata/fastly-plugin/commit/93068a1df2596b3a91bd506c5d942aceb72226f6))
- Go on looking visitors up after one lookup is refused by a gateway's own page, where every lookup stopped for half a minute ([`a4aae25`](https://github.com/internetdata/fastly-plugin/commit/a4aae255195565bb8b2970c675bb572be2d65ada))
- Keep a login out of the log when it's written into `INTERNETDATA_BASE_URL` with no `https://` in front ([`a4aae25`](https://github.com/internetdata/fastly-plugin/commit/a4aae255195565bb8b2970c675bb572be2d65ada))

## 1.0.7 - 2026-12-27

### Fixes

- Tell your server who called, in `Fastly-Client-IP` and at the end of `X-Forwarded-For`. Compute sends neither, and passed on what the visitor wrote ([`ac188d0`](https://github.com/internetdata/fastly-plugin/commit/ac188d00a13722b226adcf53cf1acfc6ca2fd07b), [`76811da`](https://github.com/internetdata/fastly-plugin/commit/76811da3d28b700b8eac3e91dc245ac73b491931))
- Look up a path that can step out of `ALLOW_PATHS`, such as `/webhooks/..%252Fadmin`, which was taken for one under `/webhooks/`. A visitor you refuse could get in that way ([`ac188d0`](https://github.com/internetdata/fastly-plugin/commit/ac188d00a13722b226adcf53cf1acfc6ca2fd07b), [`76811da`](https://github.com/internetdata/fastly-plugin/commit/76811da3d28b700b8eac3e91dc245ac73b491931))
- Keep a failed lookup for ten seconds, so a page with 30 files no longer waits out `TIMEOUT_MS` for each ([`ac188d0`](https://github.com/internetdata/fastly-plugin/commit/ac188d00a13722b226adcf53cf1acfc6ca2fd07b), [`76811da`](https://github.com/internetdata/fastly-plugin/commit/76811da3d28b700b8eac3e91dc245ac73b491931))
- Ask a visitor no answer came for to try again in a minute, where `FAIL_CLOSED` showed them your `BLOCK_MESSAGE` ([`ac188d0`](https://github.com/internetdata/fastly-plugin/commit/ac188d00a13722b226adcf53cf1acfc6ca2fd07b))
- Leave `/webhooks/group%2Fproject` alone with `ALLOW_PATHS=/webhooks/`, since it steps out of nothing ([`ac188d0`](https://github.com/internetdata/fastly-plugin/commit/ac188d00a13722b226adcf53cf1acfc6ca2fd07b))
- Keep the `X-InternetData` header within 7,000 characters when a name in it is very long ([`ac188d0`](https://github.com/internetdata/fastly-plugin/commit/ac188d00a13722b226adcf53cf1acfc6ca2fd07b), [`76811da`](https://github.com/internetdata/fastly-plugin/commit/76811da3d28b700b8eac3e91dc245ac73b491931))
- Cache answers when `INTERNETDATA_BASE_URL` has a path ([`ac188d0`](https://github.com/internetdata/fastly-plugin/commit/ac188d00a13722b226adcf53cf1acfc6ca2fd07b))

## 1.0.6 - 2026-12-27

### Fixes

- Say in the log when `BLOCK_COMPANIES` reads names with only commas between them, such as `Example Inc, Acme Inc`, as one company. Put a semicolon between two ([`23d4bff`](https://github.com/internetdata/fastly-plugin/commit/23d4bffa7f07c5b10e39508421c53f111ab50bce))
- Take an `INTERNETDATA_BASE_URL` with an `@` in its path, which was refused as a login ([`7001a07`](https://github.com/internetdata/fastly-plugin/commit/7001a071e37eaf6f3f06ebdd028d981a70351c76))
- Take SDK 3.9.1, which recognizes four more crawlers ([`0c59ba1`](https://github.com/internetdata/fastly-plugin/commit/0c59ba131a9300a20b2a371fa8a677d83c7237bc))

## 1.0.5 - 2026-12-26

### Fixes

- Drop a visitor's own copy of the `X-InternetData` header when its name holds any mark a web server reads as a dash, such as `~` ([`be5b904`](https://github.com/internetdata/fastly-plugin/commit/be5b9043fe0adfaaa0fe0f75fdc25a79e1734e3c))
- Take SDK 3.9.0, and name an `INTERNETDATA_BASE_URL` with a login in it as a wrong setting ([`be5b904`](https://github.com/internetdata/fastly-plugin/commit/be5b9043fe0adfaaa0fe0f75fdc25a79e1734e3c)), ([`3ca814e`](https://github.com/internetdata/fastly-plugin/commit/3ca814e26fa1bcb985a1bf30ca9b772aaf28084b))

## 1.0.4 - 2026-12-24

### Fixes

- Publish at all: the config store and the secret store shared a name, which Fastly refuses, so the first `fastly compute publish` ended in a `409`. The secret store is now `internetdata_secrets` ([`f23041d`](https://github.com/internetdata/fastly-plugin/commit/f23041d97cfe8103da652add328e70baed3aef70))

## 1.0.3 - 2026-12-24

### Fixes

- Drop a visitor's own copy of the `X-InternetData` header when its name is spelled with a dot, which PHP reads as the same name ([`e5c5241`](https://github.com/internetdata/fastly-plugin/commit/e5c52413f6a023fb297cc4f700ad564f46638781))
- Stop holding each new visitor for the whole time limit in an outage where the API answers with an error page, or with headers alone ([`f8015bb`](https://github.com/internetdata/fastly-plugin/commit/f8015bb7bdb2f20e4f18a57ca4d1e9149e8fad5c))

## 1.0.2 - 2026-12-24

### Fixes

- Say in the log that a visitor was refused, not let through, when a lookup fails under `FAIL_CLOSED` ([`80e5a1a`](https://github.com/internetdata/fastly-plugin/commit/80e5a1afee1883339e296d836020e8461e6a3898))
- Take a company whose name holds a domain in `BLOCK_COMPANIES`, such as `Amazon.com, Inc.`, which stopped every check ([`80e5a1a`](https://github.com/internetdata/fastly-plugin/commit/80e5a1afee1883339e296d836020e8461e6a3898))

## 1.0.1 - 2026-12-24

### Fixes

- Never refuse a visitor on iCloud Private Relay, WARP or a company gateway as a proxy: `relay` alone decides about them ([`232a738`](https://github.com/internetdata/fastly-plugin/commit/232a7384989316c9e4eb9e978fd98a7e5bacbcf2))
- Log a failed lookup and a refused key once a minute, rather than once ([`232a738`](https://github.com/internetdata/fastly-plugin/commit/232a7384989316c9e4eb9e978fd98a7e5bacbcf2))

## 1.0.0 - 2026-12-23

### Features

- Look up every visitor in a Fastly Compute service, and refuse the ones your rules match ([`5556b96`](https://github.com/internetdata/fastly-plugin/commit/5556b96da49325c687ad56924018ad8c650f0d13))
