
# @nfq/feature-flags

# Table of Contents
- [Description](#description)
- [Installation](#installation)
- [Configuration](#configuration)
  - [eslint.config.mjs](#eslintconfigmjs)
  - [next.config.js](#nextconfigjs)
  - [next.config.js with SWC](#nextconfigjs-using-it-with-swc)
  - [webpack.config.js](#webpackconfigjs)
  - [Sass](#sass)
  - [package.json](#packagejson)
  - [generate:types](#generatetypes)
  - [tsconfig.json](#tsconfigjson)
  - [feature files](#feature-files)
    - [YAML files](#yaml-files)
    - [JS files](#js-files)
  - [.babelrc](#babelrc)
- [Configuration Settings (Babel Plugin)](#configuration-settings-babel-plugin)
- [JSX props](#jsx-props)
- [Usage](#usage)
  - [Plain js Examples](#plain-js-examples)
  - [React Examples](#react-examples)
- [Contributions](#contributions)
- [Licence](#licence)
- [Questions](#questions)

## Description: [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
This is an node module that aims for simple configuration and usage of feature flags. It is build for especially build time feature flags to enable treeshaking of unshipped features depending on the environment.
## Installation:
To install the package run
```sh
npm install @nfq/feature-flags
```
if you are in yarn
```sh
yarn add @nfq/feature-flags
```
or on pnpm
```sh
pnpm install @nfq/feature-flags
```
---
---
## Configuration:
To use feature flags there is some small configuration needed:

---
### eslint.config.mjs:

To prevent eslint from complaining about not existing modules there is an eslint function to set some rules for you. It sets the `import/no-unresolved` rule so it ignores the imports you pass.

The Function params used are the featureFlagImport option and the jsxImport option of the plugin config to prevent eslint from firing on these pseudo imports.

example:

```javascript
import {NFQEslintConfig} from '@nfq/eslint-config';
import createFeatureFlags from '@nfq/feature-flags/eslint';
import {defineConfig} from 'eslint/config';

const featureFlags = createFeatureFlags(['@app/features', '@app/features/jsx']);

export default defineConfig([
    {
        extends: [NFQEslintConfig],
        rules: {...featureFlags.rules}
    }
]);
```
---
### next.config.js:

If you are in an nextjs environment you need some extra config to tell webpack to rebuild its cache when your feature flags change. So here is also some little helper. It needs the phase nextjs passes to your config.

example:
```javascript
const {withFeatureFlags} = require('@nfq/feature-flags/next');

module.exports = phase => withFeatureFlags({
    // nextjs config like normal.
}, {phase});
```
---
### next.config.js using it with SWC:

If you are in an nextjs environment and want to use it with SWC you need some extra config to tell SWC about the Plugin and also use selected environments and feature flags you defined in the [JS feature files](#js-files) (`features.*.js`). The SWC plugin gets the flags of all environments through `featureFlags` and picks the one named in `featureEnv` (default `stage`). The options `deprecationEnv`, `featureFlagImport`, `jsxImport`, `jsxWithFeature` and `jsxWithoutFeature` work like in the babel config, with the same defaults.

example:
```javascript
const {withFeatureFlags} = require('@nfq/feature-flags/next');
const liveFeatures = require('./features.live');
const stageFeatures = require('./features.stage');

module.exports = phase => withFeatureFlags({
    // nextjs config like normal.
    experimental: {
        swcPlugins: [[
            '@nfq/feature-flags', {
                featureEnv: process.env.FEATURE_ENV || 'stage',
                featureFlags: {
                    live: liveFeatures,
                    stage: stageFeatures
                },
                // optional settings. These are the defaults and can be omitted.
                deprecationEnv: 'live',
                featureFlagImport: '@app/features',
                jsxImport: '@app/features/jsx',
                jsxWithFeature: 'WithFeature',
                jsxWithoutFeature: 'WithoutFeature'
            }
        ]]
    },
}, {phase});
```

$${\color{red}Warning!!}$$
For the Plugin to work you have to make sure its the right Version in conjunction of the SWC core version used by your nextjs version. The plugin version names the first Next.js version it works with, and it works up to the Next.js version of the next plugin release. So take the newest plugin version that is not above your Next.js version (Next.js 16.3 → plugin `16.1.x`).

| Next.js                  | Plugin Version                   |
| ------------------------ | -------------------------------- |
| `16.4.*` and newer       | `16.4.*`                         |
| `16.1.*` to `16.3.*`     | `16.1.*`                         |
| `15.4.*` to `16.0.*`     | `15.4.*`                         |
| `15.2.*` to `15.3.*`     | `15.2.*`                         |
| `15.0.0-canary.173`      | `3.2.0-next.15.0.0-canary.173.1` |
| SWC core `0.9*.*`        | `3.*.*`                          |

---
### webpack.config.js:

If you don't use nextjs but webpack use this instead. It appends the flags of the current `FEATURE_ENV` to the webpack cache version, so the cache is rebuilt when your flags change.
The param can be an Object or an function (also an async one). The config needs a `cache` object with a `version` string, and the flags are read from the [JS feature file](#js-files) `features.{FEATURE_ENV}.js`.

example:
```javascript
const {withFeatureFlags} = require('@nfq/feature-flags/webpack');

module.exports = withFeatureFlags({
    // webpack config like normal.
    cache: {type: 'filesystem', version: ''}
});
```
---
### Sass:

Feature flags also work in SCSS. The flags come from the [YAML feature files](#yaml-files).

1. Let webpack generate a `_features.scss` file from the YAML file of the current `FEATURE_ENV`. The plugin writes it once on start and again whenever a file in `featurePath` changes.

    ```javascript
    const {WatchFeatureFlagsPlugin} = require('@nfq/feature-flags/webpack');

    module.exports = {
        // webpack config like normal.
        plugins: [
            new WatchFeatureFlagsPlugin({featurePath: './features', outputPath: './src/styles'})
        ]
    };
    ```

    Both options are required. The generated file configures the package's SCSS module with your flags and defines one variable per flag (`$COOL_FEATURE: 'COOL_FEATURE';`).

2. Register the Sass functions and the logger with your Sass compiler (the package needs `sass` installed). The functions read the flags of `deprecationEnv` to warn about features that are already active there; the logger turns these warnings into readable console output.

    ```javascript
    const {featureFlags, featureFlagsLogger} = require('@nfq/feature-flags/sass');

    const sassOptions = {
        functions: featureFlags({deprecationEnv: 'live', featurePath: './features'}),
        logger: featureFlagsLogger()
    };
    ```

    | Option         | type   | Default    | Description                                                  |
    | -------------- | ------ | ---------- | ------------------------------------------------------------ |
    | deprecationEnv | string | live       | The feature env whose flags are checked to show deprecations. |
    | featurePath    | string | ./features | The folder with the YAML feature files.                      |

3. Use the generated file first (it configures the flags), then the mixins:

    ```scss
    @use './features' as *;
    @use '@nfq/feature-flags/features' as ff;

    .teaser {
        @include ff.withFeature($COOL_FEATURE) {
            display: grid;
        }

        @include ff.withoutFeature($COOL_FEATURE, '2026-07-14') {
            display: block;
        }
    }
    ```

    `withFeature` outputs its content only if the flag is true, `withoutFeature` only if it is false. The optional second parameter works like the `deprecatesOn` prop of the [JSX components](#jsx-props): a date (YYYY-MM-DD) warns once it has passed, `'never'` never warns, and without it you get a warning as soon as the flag is true in `deprecationEnv`.
### package.json

To tell webpack that your project is treeshakeble you need to set an flag for it.
[Webpack documentation for sideEffects](https://webpack.js.org/guides/tree-shaking/#mark-the-file-as-side-effect-free)

example:
```json
{
    ...
    "sideEffects": [
        "**/*.css"
    ],
    ...
}
```

Also to tell the plugin and module on build time in which environment it is running you have to set an
`FEATURE_ENV=` variable these define your possible environments.

example:
```json
{
    ...
    "scripts": {
        "build:live": "yarn generate:types && cross-env FEATURE_ENV=live next build --webpack",
        "build:stage": "yarn generate:types && cross-env FEATURE_ENV=stage next build --webpack",
        "dev": "yarn generate:types && cross-env FEATURE_ENV=dev next dev --webpack",
        "generate:types": "nfq-generate-types -f \"@app/features\" -j \"@app/features/jsx\" -i \"WithFeature\" -x \"WithoutFeature\" -e stage"
    },
    ...
}
```
---
### generate:types:

The feature flags and the jsx components are pseudo imports. To give typescript types for them the package has an cli `nfq-generate-types`. It writes `types/featureFlags.d.ts` with all flags of your [JS feature file](#js-files) `features.{env}.js` and `types/featureJsx.d.ts` with the jsx components. Run it before every build.

| Option                | Description                                                                          |
| --------------------- | ------------------------------------------------------------------------------------ |
| -f, --feature-import  | The import name for feature flags. Same as the featureFlagImport option.             |
| -j, --jsx-import      | The import name for the jsx components. Same as the jsxImport option.                |
| -i, --feature-name    | The name of the with feature jsx component. Same as the jsxWithFeature option.       |
| -x, --no-feature-name | The name of the without feature jsx component. Same as the jsxWithoutFeature option. |
| -e, --env             | The feature env to take the flags from.                                              |
| -h, --help            | Displays the help guide.                                                             |

example:
```sh
nfq-generate-types -f "@app/features" -j "@app/features/jsx" -i "WithFeature" -x "WithoutFeature" -e stage
```
---
### tsconfig.json:

Point the pseudo imports to your feature file and the generated jsx types so tools that resolve through `paths` find them.

example:
```json
{
    "compilerOptions": {
        ...
        "paths": {
            ...
            "@app/features": ["./features.dev.js"],
            "@app/features/jsx": ["./types/featureJsx.d.ts"]
        }
    }
}
```
---
### feature files:

Last but not least you need some feature files that define your flags for the environments. There are two formats, and which one is read depends on the part of the package:

| Part                                                        | Reads                                                    |
| ----------------------------------------------------------- | -------------------------------------------------------- |
| Babel plugin (default)                                      | [YAML files](#yaml-files) `./features/{FEATURE_ENV}.yml` |
| Babel plugin with `isJs: true`                              | [JS files](#js-files) `./features.{FEATURE_ENV}.js`      |
| SWC plugin (through your next.config.js)                    | [JS files](#js-files)                                    |
| `next` and `webpack` `withFeatureFlags`, `nfq-generate-types` | [JS files](#js-files)                                    |
| `WatchFeatureFlagsPlugin` and the Sass functions            | [YAML files](#yaml-files)                                |

So a Next.js project with SWC uses the JS files, and a project that builds with Babel or Sass uses the YAML files. The FEATURE_ENV part of the file name is your defined environment.

#### YAML files:

One file per environment in the `./features` folder (`.yml` or `.yaml`). Each flag is set by its `enabled` value:

```yaml
feature_flag:
  flags:
    COOL_FEATURE:
      enabled: true
    OLD_FEATURE:
      enabled: false
```

The Babel plugin throws if there is no file for the current `FEATURE_ENV`. The file of `deprecationEnv` is optional for the Babel plugin, but the Sass functions need it.

#### JS files:

One file per environment that exports an object of booleans. These files HAVE to live in your project root directory!

```javascript
// features.live.js
module.exports = {COOL_FEATURE: false};
```

---
### .babelrc:

change it to an babel.config.js file because we need some functions.

example:
```javascript
const {withFeatureFlags} = require('@nfq/feature-flags/babel');

module.exports = withFeatureFlags({
    plugins: [...],
    presets: [...]
}, {
    // optional settings. These are the defaults and can be omitted.
    deprecationEnv: 'live',
    featureFlagImport: '@app/features',
    jsxImport: '@app/features/jsx',
    jsxWithFeature: 'WithFeature',
    jsxWithoutFeature: 'WithoutFeature',
    isJs: false
});
```

The plugin is added to `plugins` and to the `plugins` of every entry in `env`. The flags are cached per `FEATURE_ENV`.

---
---
## Configuration Settings (Babel Plugin)

| Option            | type    | Default           | Description                                                                                                          |
| ----------------- | ------- | ----------------- | -------------------------------------------------------------------------------------------------------------------- |
| deprecationEnv    | string  | live              | The feature env identifier that gets checked to show deprecations.                                                   |
| featureFlagImport | string  | @app/features     | The import name to use if you want to import an feature flag                                                         |
| jsxImport         | string  | @app/features/jsx | The import name to use if you want to import jsx helpers for react.                                                  |
| jsxWithFeature    | string  | WithFeature       | The jsx component name to mark an subtree to only show with an specific feature                                      |
| jsxWithoutFeature | string  | WithoutFeature    | The jsx component name to mark an subtree to only show without an specific feature                                   |
| isJs              | boolean | false             | Read the flags from the [JS files](#js-files) `./features.{env}.js` instead of the [YAML files](#yaml-files).       |

---
---
## JSX props

You can import to JSX components both names defined in the babel settings section.
Both have the exact same props you can use.
 - The `jsxWithFeature` component will only render its subtree if the feature is set to true.
 - The `jsxWithoutFeature` component will only render its subtree if the feature is set to false.

| Prop            | type                              | required           | Description |
| --------------- | --------------------------------- | :----------------: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| feature         | FeatureFlag or Array[FeatureFlag] | :heavy_check_mark: | Defines the feature the component should look up to determine if it should render or not.                                                                                                                            |
| deprecatesOn    | TimeString (YYYY-MM-DD format)    |                    | Define an date on which the babel module will throw deprecation messages for this feature. If none is set you will get deprecation warnings if an feature is configured as true on the `deprecationEnv` environment. |
| neverDeprecates | boolean                           |                    | If set to true the feature will never throw deprecation warnings.                                                                                                                                                    |

---
---
## Usage:
features.live.js (live as example FEATURE_ENV; or `features/live.yml` as [YAML file](#yaml-files)):
```javascript
module.exports = {COOL_FEATURE: false};
```
features.stage.js (stage as example FEATURE_ENV):
```javascript
module.exports = {COOL_FEATURE: true};
```
---
### Plain js Examples:
```javascript
import {COOL_FEATURE} from '@app/features';

const oldFunction = () => {
    /* ... */
}

const newShinyFunction = () => {
    /* ... */
}

const featureOrNot = () => {
    if (COOL_FEATURE) {
        newShinyFunction();
    } else {
        oldFunction();
    }
}
```

```javascript
import {COOL_FEATURE} from '@app/features';

const featureOrNot = () => {
    /* ... */
    (COOL_FEATURE) && console.log('OnlyNew')
    /* ... */
}
```
---
### React Examples:

```jsx
import {Component} from 'react';

import {COOL_FEATURE} from '@app/features';
import {WithFeature, WithoutFeature} from '@app/features/jsx';
import Live from 'Components/Live'; // gets eliminated on stage environment because feature is true.
import Stage from 'Components/Stage'; // gets eliminated on Live environment because feature is true.

export default class Test extends Component {
    render() {
        return (
            <div>
                <WithFeature feature={COOL_FEATURE}>
                    <p>This is only rendered and in the final bundle if the feature is active</p>
                    <Stage />
                </WithFeature>
                <WithoutFeature feature={COOL_FEATURE}>
                    <p>This is only rendered and in the final bundle if the feature is inactive</p>
                    <Live />
                </WithoutFeature>
            </div>
        )
    }
}
```

deprecateOn:
```jsx
import {Component} from 'react';

import {COOL_FEATURE} from '@app/features';
import {WithFeature} from '@app/features/jsx';

export default class Test extends Component {
    render() {
        return (
            <div>
                <WithFeature deprecatesOn="2021-07-14" feature={COOL_FEATURE}>
                    <p>Sends an deprecation warning on build time if date is greater then deprecateOn</p>
                </WithFeature>
            </div>
        )
    }
}
```
---
---
## Contributions:
.NFQ | Christoph Kruppe

---
---
## License:
The licence used is: `MIT`
Click on licence badge for licence details:
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

---
---
## Questions:
If you have any furter questions please contact the following email address:
email: c.kruppe@nfq.de
