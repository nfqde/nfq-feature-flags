const fs = require('fs');
const path = require('path');

/**
 * Generate Type Files.
 *
 * @param {string} featureFlagImport The import name for feature flags configured in your babel config.
 * @param {string} jsxImport         The import name for the jsx components that render feature flags. As configured in your babel config.
 * @param {string} jsxWithFeature    The name of the with feature flag jsx component. As configured in your babel config.
 * @param {string} jsxWithoutFeature The name of the without feature flag jsx component. As configured in your babel config.
 * @param {string} usedEnv           The env to use the flags from.
 */
const generateTypeFiles = (featureFlagImport, jsxImport, jsxWithFeature, jsxWithoutFeature, usedEnv) => {
    const rootPath = process.cwd();
    const featureJsx = `/* eslint-disable max-classes-per-file, react/no-multi-comp */
declare module '${jsxImport}' {
    import type {ReactNode} from 'react';
    import {Component} from 'react';

    /**
     * Defines the props shared by the \`${jsxWithFeature}\` and \`${jsxWithoutFeature}\` JSX helpers from \`${jsxImport}\`.
     * These props define which feature flag(s) decide whether the wrapped subtree is kept in the bundle.
     * They also control if and when the build should emit deprecation warnings for the guarded feature.
     */
    interface IFeature {
        /**
         * The React subtree that is conditionally rendered depending on the state of the configured feature flag(s).
         * If the condition is not met for the current environment, this subtree is removed from the final bundle.
         * This makes it possible to ship environment specific code without any runtime overhead.
         */
        children: ReactNode;
        /**
         * An optional date in the \`YYYY-MM-DD\` format from which on the build emits deprecation messages for this feature.
         * If omitted, deprecation warnings are emitted as soon as the feature is configured as \`true\` on the \`deprecationEnv\` environment.
         * Use this to remind the team to clean up feature guarded code once a feature is fully released.
         */
        deprecatesOn?: string;
        /**
         * The feature flag or list of feature flags (imported from \`${featureFlagImport}\`) that decide whether the subtree is rendered.
         * When an array is passed, all flags are combined with a logical AND, so every flag has to be active.
         * The value is resolved at build time and is not evaluated at runtime.
         */
        feature: boolean[] | boolean;
        /**
         * If set to \`true\`, the build never emits deprecation warnings for this feature usage.
         * This is useful for long living flags, like environment specific debug helpers, that are not meant to be removed.
         * When set, the \`deprecatesOn\` date and the \`deprecationEnv\` check are ignored for this usage.
         */
        neverDeprecates?: boolean;
    }

    /**
     * Renders its children only if the given feature flag(s) are active in the current build environment.
     * The component is resolved at build time and therefore has no runtime cost.
     * If the feature is inactive, the whole subtree, including otherwise unused imports, is eliminated from the bundle.
     *
     * @param props                 The component props.
     * @param props.children        The React subtree that is only rendered if the feature is active.
     * @param props.deprecatesOn    An optional \`YYYY-MM-DD\` date after which deprecation warnings are emitted on build.
     * @param props.feature         The feature flag or list of feature flags that all have to be active.
     * @param props.neverDeprecates If \`true\`, no deprecation warnings are ever emitted for this usage.
     * @returns The children if the feature is active, otherwise nothing.
     *
     * @example
     * \`\`\`tsx
     * import {SCREEN_BADGE} from '${featureFlagImport}';
     * import {${jsxWithFeature}} from '${jsxImport}';
     *
     * <${jsxWithFeature} feature={SCREEN_BADGE}>
     *     <ScreenBadge />
     * </${jsxWithFeature}>
     * \`\`\`
     */
    export class ${jsxWithFeature} extends Component<IFeature, any> {}
    /**
     * Renders its children only if the given feature flag(s) are inactive in the current build environment.
     * It is the counterpart of \`${jsxWithFeature}\` and is typically used to keep the old implementation until a feature is released.
     * The component is resolved at build time, so the unused branch is removed from the bundle.
     *
     * @param props                 The component props.
     * @param props.children        The React subtree that is only rendered if the feature is inactive.
     * @param props.deprecatesOn    An optional \`YYYY-MM-DD\` date after which deprecation warnings are emitted on build.
     * @param props.feature         The feature flag or list of feature flags that decide whether the subtree is removed.
     * @param props.neverDeprecates If \`true\`, no deprecation warnings are ever emitted for this usage.
     * @returns The children if the feature is inactive, otherwise nothing.
     *
     * @example
     * \`\`\`tsx
     * import {SCREEN_BADGE} from '${featureFlagImport}';
     * import {${jsxWithoutFeature}} from '${jsxImport}';
     *
     * <${jsxWithoutFeature} feature={SCREEN_BADGE}>
     *     <LegacyBadge />
     * </${jsxWithoutFeature}>
     * \`\`\`
     */
    export class ${jsxWithoutFeature} extends Component<IFeature, any> {}
}`;

    try {
        // eslint-disable-next-line n/no-sync
        fs.mkdirSync(`${rootPath}/types`);
    } catch (e) {}

    // eslint-disable-next-line n/no-sync
    fs.writeFileSync(`${rootPath}/types/featureJsx.d.ts`, featureJsx);

    // eslint-disable-next-line security/detect-non-literal-require
    const flags = require(path.resolve(rootPath, `./features.${usedEnv}.js`)) || {};

    const featureFlags = `declare module '${featureFlagImport}' {
    ${Object.keys(flags).map(key => `export const ${key}: boolean;`).join('\n    ')}
}`;

    // eslint-disable-next-line n/no-sync
    fs.writeFileSync(`${rootPath}/types/featureFlags.d.ts`, featureFlags);
};

module.exports = generateTypeFiles;