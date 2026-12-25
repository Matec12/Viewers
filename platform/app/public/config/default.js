/** @type {AppTypes.Config} */

// Secure, minimal default configuration.
//
// This is what a plain production build with no APP_CONFIG produces, so it is
// deliberately locked down:
//   - The local file data source (`dicomlocal`) and the runtime `?url=` sources
//     (`dicomjson`, `dicomwebproxy`) are NOT enabled — they widen the attack
//     surface of a default deployment.
//   - `?customization=` URL loading is OFF: no `customizationUrlPrefixes` are
//     configured, so any `?customization=` value is rejected (and aborts boot
//     rather than silently loading).
//   - `dangerouslyUseDynamicConfig` (the `configUrl` query parameter) is off.
//
// It does not need to "just work" untouched — point the data source below at
// your own DICOMweb server. For a fully-featured setup with every data source
// and customization loading enabled, see config/dev.js (local development) and
// config/netlify.js (the public demo deploy).
window.config = {
  name: 'config/default.js',
  // ---- RadSync -------------------------------------------------------------
  /**
   * No logo in the viewer header.
   *
   * The viewer only ever opens inside the portal, whose own bar above it
   * already carries the RadSync logo and the back button — a second logo here
   * just repeats it. The header renders `createLogoComponentFn() || <OHIFLogo />`,
   * so this must return an element that renders nothing: returning `null`
   * would bring the OHIF logo straight back.
   */
  whiteLabeling: {
    createLogoComponentFn: function (React) {
      return React.createElement('span', { 'aria-hidden': true });
    },
  },
  /**
   * OHIF's "for investigational use only" banner, which it shows once per
   * browser session unless told otherwise. It names OHIF, not RadSync, and
   * appeared over every first study a doctor opened. Removing it does not
   * change the regulatory position — that rests with how RadSync is used and
   * cleared, not with this notice.
   */
  investigationalUseDialog: {
    option: 'never',
  },
  /**
   * Text under each main-toolbar icon, like a desktop PACS. Keys are toolbar
   * button ids; a button not listed here shows its own (longer) label, which
   * is also always the hover tooltip. Set to `false` for OHIF's icon-only bar.
   */
  toolbarLabels: {
    WindowLevel: 'W/L',
    'rotate-right': 'Rotate',
    flipHorizontal: 'Flip',
    Magnify: 'Magnify',
    StackScroll: 'Scroll',
    ImageSliceSync: 'Sync',
    ReferenceLines: 'Ref lines',
    TagBrowser: 'DICOM',
    Crosshairs: 'Crosshair',
    Reset: 'Reset',
    InfoLayer: 'Info',
    VOISync: 'W/L sync',
    'HP-default': 'Hanging',
    Fullscreen: 'Maximize',
    Thumbnails: 'Series',
    // shown when picked from the Measure dropdown
    Bidirectional: 'Bidirect.',
    ArrowAnnotate: 'Arrow',
    EllipticalROI: 'Ellipse',
    RectangleROI: 'Rectangle',
    PlanarFreehandROI: 'Freehand',
    SplineROI: 'Spline',
    LivewireContour: 'Livewire',
    CobbAngle: 'Cobb',
    // shown when picked from the More dropdown
    invert: 'Invert',
    Capture: 'Capture',
    TrackballRotate: '3D rotate',
    ImageOverlayViewer: 'Overlay',
    CalibrationLine: 'Calibrate',
    AdvancedMagnify: 'Mag probe',
    WindowLevelRegion: 'W/L region',
  },
  // ---------------------------------------------------------------------------
  routerBasename: null,
  // whiteLabeling: {},
  extensions: [],
  modes: [],
  /**
   * RadSync toolbar: the tools doctors use most sit on the bar instead of in
   * OHIF's "More tools" menu, plus a one-click MPR button. These edit the
   * cornerstone extension's own toolbar definitions, so OHIF's buttons and
   * their behaviour are unchanged; only where they appear moves.
   */
  customizationService: {
    global: {
      'cornerstone.toolbarButtons': {
        $push: [
          {
            id: 'InfoLayer',
            uiType: 'ohif.toolButton',
            props: {
              icon: 'launch-info',
              label: 'Info layer',
              tooltip: 'Show or hide the text in the image corners',
              commands: 'toggleViewportOverlays',
              evaluate: 'evaluate.action',
            },
          },
          {
            id: 'VOISync',
            uiType: 'ohif.toolButton',
            props: {
              icon: 'viewport-window-level',
              label: 'W/L sync',
              tooltip: 'Apply window/level changes to every viewport of the same modality',
              commands: { commandName: 'toggleSynchronizer', commandOptions: { type: 'voi' } },
              evaluate: [
                'evaluate.cornerstone.synchronizer',
                { name: 'evaluate.viewport.supported', unsupportedViewportTypes: ['video', 'volume3d'] },
              ],
            },
          },
          {
            id: 'Fullscreen',
            uiType: 'ohif.toolButton',
            props: {
              icon: 'icon-tool-expand',
              label: 'Full screen',
              tooltip: 'Full screen (Esc to leave)',
              commands: 'toggleFullscreen',
              evaluate: 'evaluate.action',
            },
          },
          {
            id: 'Thumbnails',
            uiType: 'ohif.toolButton',
            props: {
              icon: 'tab-studies',
              label: 'Series thumbnails',
              tooltip: 'Show or hide the series panel',
              commands: { commandName: 'toggleSidePanel', commandOptions: { side: 'left' } },
              evaluate: 'evaluate.action',
            },
          },
          { id: 'HangingProtocols', uiType: 'ohif.toolButtonList', props: { buttonSection: true } },
          {
            id: 'HP-default',
            uiType: 'ohif.toolButton',
            props: {
              icon: 'layout-common-1x2',
              label: 'Default',
              commands: { commandName: 'setHangingProtocol', commandOptions: { protocolId: 'default' } },
              evaluate: 'evaluate.action',
            },
          },
          {
            id: 'HP-mpr',
            uiType: 'ohif.toolButton',
            props: {
              icon: 'layout-advanced-mpr',
              label: 'MPR',
              commands: { commandName: 'setHangingProtocol', commandOptions: { protocolId: 'mpr' } },
              evaluate: { name: 'evaluate.displaySetIsReconstructable', disabledText: 'Needs a series that can be reconstructed' },
            },
          },
          {
            id: 'HP-3d-four-up',
            uiType: 'ohif.toolButton',
            props: {
              icon: 'layout-advanced-3d-four-up',
              label: '3D four up',
              commands: { commandName: 'setHangingProtocol', commandOptions: { protocolId: '3d-four-up' } },
              evaluate: { name: 'evaluate.displaySetIsReconstructable', disabledText: 'Needs a series that can be reconstructed' },
            },
          },
          {
            id: 'HP-3d-main',
            uiType: 'ohif.toolButton',
            props: {
              icon: 'layout-advanced-3d-main',
              label: '3D main',
              commands: { commandName: 'setHangingProtocol', commandOptions: { protocolId: '3d-main' } },
              evaluate: { name: 'evaluate.displaySetIsReconstructable', disabledText: 'Needs a series that can be reconstructed' },
            },
          },
          {
            id: 'HP-axial-primary',
            uiType: 'ohif.toolButton',
            props: {
              icon: 'layout-advanced-axial-primary',
              label: 'Axial primary',
              commands: { commandName: 'setHangingProtocol', commandOptions: { protocolId: 'axial-primary' } },
              evaluate: { name: 'evaluate.displaySetIsReconstructable', disabledText: 'Needs a series that can be reconstructed' },
            },
          },
          {
            id: 'HP-3d-only',
            uiType: 'ohif.toolButton',
            props: {
              icon: 'layout-advanced-3d-only',
              label: '3D only',
              commands: { commandName: 'setHangingProtocol', commandOptions: { protocolId: '3d-only' } },
              evaluate: { name: 'evaluate.displaySetIsReconstructable', disabledText: 'Needs a series that can be reconstructed' },
            },
          },
          {
            id: 'HP-3d-primary',
            uiType: 'ohif.toolButton',
            props: {
              icon: 'layout-advanced-3d-primary',
              label: '3D primary',
              commands: { commandName: 'setHangingProtocol', commandOptions: { protocolId: '3d-primary' } },
              evaluate: { name: 'evaluate.displaySetIsReconstructable', disabledText: 'Needs a series that can be reconstructed' },
            },
          },
          {
            id: 'HP-frame-view',
            uiType: 'ohif.toolButton',
            props: {
              icon: 'layout-common-2x2',
              label: 'Frame view',
              commands: { commandName: 'setHangingProtocol', commandOptions: { protocolId: 'frame-view' } },
              evaluate: 'evaluate.action',
            },
          },
          {
            id: 'MPR',
            uiType: 'ohif.toolButton',
            props: {
              icon: 'icon-mpr',
              label: 'MPR',
              tooltip: 'Axial, sagittal and coronal views (click again to go back)',
              commands: {
                commandName: 'toggleHangingProtocol',
                commandOptions: { protocolId: 'mpr' },
              },
              evaluate: {
                name: 'evaluate.displaySetIsReconstructable',
                disabledText: 'This series cannot be shown in MPR',
              },
            },
          },
        ],
      },
      'cornerstone.toolbarSections': {
        primary: {
          $set: [
            'WindowLevel',
            'Pan',
            'Zoom',
            'MeasurementTools',
            'rotate-right',
            'flipHorizontal',
            'Magnify',
            'StackScroll',
            'HangingProtocols',
            'ImageSliceSync',
            'VOISync',
            'ReferenceLines',
            'InfoLayer',
            'Cine',
            'Layout',
            'Thumbnails',
            'Fullscreen',
            'Reset',
            'MPR',
            'Crosshairs',
            'TagBrowser',
            'MoreTools',
          ],
        },
        HangingProtocols: {
          $set: [
            'HP-default',
            'HP-mpr',
            'HP-3d-four-up',
            'HP-3d-main',
            'HP-axial-primary',
            'HP-3d-only',
            'HP-3d-primary',
            'HP-frame-view',
          ],
        },
        MeasurementTools: { $push: ['Angle', 'CobbAngle', 'Probe'] },
        MoreTools: {
          $set: [
            'invert',
            'Capture',
            'TrackballRotate',
            'ImageOverlayViewer',
            'CalibrationLine',
            'AdvancedMagnify',
            'WindowLevelRegion',
            'UltrasoundDirectionalTool',
            'SegmentLabelTool',
          ],
        },
      },
    },
  },

  // --- URL-driven customizations (?customization=) ----------------------------
  // OFF by default. To allow loading customization data files from the URL, set
  // `customizationUrlPrefixes` to a map of allowed prefixes. The `default` prefix
  // (no slashes) is used for values with no leading slash; every other prefix
  // must start AND end with a slash and is matched against the leading
  // `/segment/` of the value. Files are fetched and parsed as JSONC data — they
  // are never executed. Example (left disabled here on purpose):
  //
  // customizationUrlPrefixes: {
  //   default: './customizations/',                       // ?customization=tools/ctPresets
  //   '/remote/': 'https://cdn.example.com/ohif-custom/', // ?customization=/remote/siteA
  // },
  // ----------------------------------------------------------------------------

  // --- Native ("next") Generic Viewport --------------------------------------
  // OFF by default. Set `enabled: true` (or pass ?useNextViewports=true in the
  // URL) to drive viewports through cornerstone's native GenericViewport
  // ("next") API instead of the legacy Stack/Volume viewport classes.
  genericViewports: {
    enabled: false,
    // Render backend selection: 'cpu' | 'webgl' | 'auto' | a backend id
    // registered via cornerstone's registerRenderBackend (e.g. a webgpu
    // backend), or a map with per-viewport-type overrides, e.g.
    // { default: 'webgl', orthographic: 'cpu' }. The matching URL params take
    // precedence per-session: ?viewportRendering=cpu and
    // ?orthographic.viewportRendering=cpu.
    // viewportRendering: 'auto',
  },
  // ----------------------------------------------------------------------------
  // RadSync: the portal is the study list; the viewer only ever opens one study.
  showStudyList: false,
  // some windows systems have issues with more than 3 web workers
  maxNumberOfWebWorkers: 3,
  // below flag is for performance reasons, but it might not work for all servers
  showWarningMessageForCrossOrigin: true,
  showCPUFallbackMessage: true,
  showLoadingIndicator: true,
  experimentalStudyBrowserSort: false,
  strictZSpacingForVolumeViewport: true,
  groupEnabledModesFirst: true,
  allowMultiSelectExport: false,
  maxNumRequests: {
    interaction: 100,
    thumbnail: 5,
    // Prefetch number is dependent on the http protocol. For http 2 or
    // above, the number of requests can be go a lot higher.
    prefetch: 25,
  },
  showErrorDetails: 'always', // 'always', 'dev', 'production'
  // `dangerouslyUseDynamicConfig` (load configuration from a `configUrl` query
  // parameter) is intentionally left OFF in the secure default build. See
  // config/dev.js for the documented shape.
  defaultDataSourceName: 'ohif',
  dataSources: [
    {
      // RadSync's DICOMweb server. Options carried over unchanged from the
      // 3.11 config so the upgrade alone does not change how images load.
      namespace: '@ohif/extension-default.dataSourcesModule.dicomweb',
      sourceName: 'ohif',
      configuration: {
        friendlyName: 'RADSYNC DICOM server',
        name: 'RADSYNC',
        wadoUriRoot: 'https://rsdicomsrvr.azurewebsites.net/v1',
        qidoRoot: 'https://rsdicomsrvr.azurewebsites.net/v1',
        wadoRoot: 'https://rsdicomsrvr.azurewebsites.net/v1',
        qidoSupportsIncludeField: true,
        imageRendering: 'wadors',
        // Full frames for thumbnails, as before. 3.13 defaults to the server's
        // small `thumbnail` endpoint, which is faster — but only once we know
        // this server supports it.
        thumbnailRendering: 'wadors',
        enableStudyLazyLoad: true,
        supportsFuzzyMatching: false,
        bulkDataURI: {
          enabled: false,
          relativeResolution: 'studies',
          transform: url => url.replace('/pixeldata.mp4', '/rendered'),
        },
        omitQuotationForMultipartRequest: true,
      },
    },
    {
      // RACDS DICOM server, opened at /viewer/racds?StudyInstanceUIDs=...&token=...
      // OHIF routes /viewer/<sourceName> to the matching source; plain /viewer
      // uses defaultDataSourceName. The portal links to `racds` by this name.
      namespace: '@ohif/extension-default.dataSourcesModule.dicomweb',
      sourceName: 'racds',
      configuration: {
        friendlyName: 'RACDS DICOM server',
        name: 'RACDS',
        wadoUriRoot: 'https://racds-dzcyacf7dwa2f5aj.southafricanorth-01.azurewebsites.net/wadors',
        qidoRoot: 'https://racds-dzcyacf7dwa2f5aj.southafricanorth-01.azurewebsites.net/qido',
        wadoRoot: 'https://racds-dzcyacf7dwa2f5aj.southafricanorth-01.azurewebsites.net/wadors',
        qidoSupportsIncludeField: true,
        imageRendering: 'wadors',
        thumbnailRendering: 'wadors',
        enableStudyLazyLoad: true,
        supportsFuzzyMatching: false,
        bulkDataURI: {
          enabled: false,
          relativeResolution: 'studies',
          transform: url => url.replace('/pixeldata.mp4', '/rendered'),
        },
        omitQuotationForMultipartRequest: true,
      },
    },

    // The following data sources are intentionally NOT enabled in the secure
    // default because they broaden the attack surface of a default deployment.
    // Enable them only in a deployment you control (see config/dev.js):
    //   - dicomlocal:    loads DICOM files from the user's machine.
    //   - dicomjson:     loads metadata from an arbitrary `?url=` (gate with
    //                    `dangerouslyAllowedOriginsForAuthenticatedEnvironments`).
    //   - dicomwebproxy: delegating proxy driven by `?url=`.
  ],
  httpErrorHandler: error => {
    // This is 429 when rejected from the public idc sandbox too often.
    console.warn(error.status);

    // Could use services manager here to bring up a dialog/modal if needed.
    console.warn('test, navigate to https://ohif.org/');
  },
};
