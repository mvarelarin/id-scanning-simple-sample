import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraSwitchControl,
  DataCaptureContext,
  DataCaptureView,
  FrameSourceState,
  configure,
} from "@scandit/web-datacapture-core";
import type { CapturedId } from "@scandit/web-datacapture-id";
import {
  RejectionReason,
  DriverLicense,
  IdCapture,
  IdCaptureOverlay,
  IdCaptureSettings,
  IdCard,
  IdImageType,
  Passport,
  Region,
  idCaptureLoader,
  SingleSideScanner,
  FullDocumentScanner
} from "@scandit/web-datacapture-id";

import Alert from './components/Alert';
import ResultModal from './components/ResultModal';

const SCANDIT_LICENSE_KEY = "AoHmKgCeJozKH6pPRsznb+EVYaapJ/mrsi2CATwv3DM+REAnaEEz8vh9oG22WJ+KA1aW9E1tFYY+V8I+vQzQE6grpwZARjiD3GN2QU9tXaPiERLhByanZ9E9AExYb5pVo1Uh5vxL4C+zSbpmSUGOrRtnSztEfaEyj1HwVgJHoO8FTNP/lnG59vZWwm1weSEqnk9hHIt1YlosbbYPu1ICl1VdNEaEFxcWnUOE0QFLg/NQeVq0qH+R8MR1DpwyfRmIg3VxPTxr1GoMVFf3olZFfKJULQR0RtzZjUVXf9dlmZ1QcHPJLxImRGoSkRhoX0df8XhQj8RTkk3ndQsbSWfMh49YCd/CDJRKj1a/JSRGUwYrWlApIWD58u5FxK7IXoYYK2g6GVN/zgioVn3J6kwE1VxGFFrWSZutNHVZR4d0fGivVbjHF3zBQxJC9u14eBpToVG3HdhRI/1aZqiiv3jSGzpvHh+DJf68yET9kHBiFmjMXTGkA2dbpDkX5YYnVD3wDUqmHJZSaVq/UYgjrABhlXQIuLjqZLwLM4h7k7ilEdKMkiL2bfoFxxhZ8BdIh5nr7QtGsyHHNicsfhbEO56y2ibexynpyCuBg86nVst2OvygtkFmZGsPENOcRAX5ftMpy2K1SWLJyJ9HADlNguMw+wsEzQKzMbbEsMerERHiFgPwasQheNs/t+y+rdQIeOdPCFPjWSdth2M0w2JOAc5CjTiMcCOfsRny3rGo5mzwqfVNPC62lY8zL4dbkg8vosH1R4MdXLy1TOGGung6IkJgdXeSih+vief6XRRboUD8cqrvwtKQSuRQSWSMnrdD3XslJmNsVZrjeBpvHm8iKKjbpkGJkzEjcwgVCPqK+5wS0ipc9BhR9PfhKO37btHefvys4yH3j+87WCCb7nKCymG6rHu7OrwQDQMUENLpIyKAvVmA7d4ZPkPxlQ2tVuwVFtPdLblnUwD3BBiLdieiKu7SVQW/lVUisD+o9nmMshkLnS2jakbkNo1GrsGdAQlA3kxHbbeQj+EB8Ir3SeiaxM8jXLK88N1bBWaFQFXvLYj+VM5fjpOz+/2Q0Ts6DJGICHT9gnPylOb5Y5BenrzJrzn8d/1vfY/HxzQMMXAIVgvykNX6hPSblg/ZL51M0mBAE6PAfww5EVoEOolo4fW1F0WYU9QKVbGsEroReFsub8y5bCCCT3GjOoGpOVTKbxiseohbqbM=";

interface ScannerState {
  capturedId: CapturedId | null;
  warning: string | null;
  isInitialized: boolean;
}

const App = () => {
  const [state, setState] = useState<ScannerState>({
    capturedId: null,
    warning: null,
    isInitialized: false
  });

  const dataCaptureViewRef = useRef<HTMLDivElement>(null);
  const idCaptureRef = useRef<IdCapture | null>(null);
  const cameraRef = useRef<Camera | null>(null);

  const initializeScanner = async () => {
    try {
      if (!dataCaptureViewRef.current) return;

      const view = new DataCaptureView();
      view.connectToElement(dataCaptureViewRef.current);
      view.showProgressBar();

      await configure({
        licenseKey: SCANDIT_LICENSE_KEY,
        libraryLocation: new URL("library/engine/", document.baseURI).toString(),
        moduleLoaders: [idCaptureLoader({ enableVIZDocuments: true })],
      });

      view.hideProgressBar();

      const context = await DataCaptureContext.create();
      const camera = Camera.default;
      
      await camera.applySettings(IdCapture.recommendedCameraSettings);
      await context.setFrameSource(camera);
      await view.setContext(context);
      
      cameraRef.current = camera;

      const settings = new IdCaptureSettings();
      settings.scannerType = new SingleSideScanner(true, true, true);
      // settings.scannerType = new FullDocumentScanner();
      settings.acceptedDocuments = [
        new IdCard(Region.Us), 
        new Passport(Region.Us),
        new DriverLicense(Region.Us)
      ];
      // settings.setShouldPassImageTypeToResult(IdImageType.Frame, true);

      const idCapture = await IdCapture.forContext(context, settings);
      idCaptureRef.current = idCapture;

      idCapture.addListener({
        didCaptureId: async (capturedId: CapturedId) => {
          await idCapture.setEnabled(false);

          console.log("capturedId", capturedId);

          setState(prev => ({ ...prev, capturedId }));
        },
        didRejectId: async (_: CapturedId, reason: RejectionReason) => {
          await idCapture.setEnabled(false);

          console.log("reason", reason);

          const message = reason === RejectionReason.Timeout
            ? "Document capture failed. Make sure the document is well lit and free of glare."
            : "Document not supported. Try scanning another document.";
          setState(prev => ({ ...prev, warning: message }));
        },
      });

      await IdCaptureOverlay.withIdCaptureForView(idCapture, view);
      await camera.switchToDesiredState(FrameSourceState.On);
      await idCapture.setEnabled(true);

      setState(prev => ({ ...prev, isInitialized: true }));

    } catch (error) {
      console.error("Scanner initialization failed:", error);
      setState(prev => ({ ...prev, warning: "Failed to initialize scanner" }));
    }
  };

  const handleCloseResult = async () => {
    setState(prev => ({ ...prev, capturedId: null }));
    if (idCaptureRef.current) {
      await idCaptureRef.current.setEnabled(true);
    }
  };

  const handleCloseWarning = async () => {
    setState(prev => ({ ...prev, warning: null }));
    if (idCaptureRef.current) {
      await idCaptureRef.current.setEnabled(true);
    }
  };

  useEffect(() => {

    if (!state.isInitialized) {
      initializeScanner();
    }

    return () => {
      if (idCaptureRef.current) {
        idCaptureRef.current.setEnabled(false);
      }
      if (cameraRef.current) {
        cameraRef.current.switchToDesiredState(FrameSourceState.Off);
      }
    };
  }, []);

  return (
    <div className="h-full">
      <div id="wrapper" className="h-full">
        <div ref={dataCaptureViewRef} id="data-capture-view" />
      </div>

      {state.warning && (
        <Alert message={state.warning} onClose={handleCloseWarning} />
      )}

      {state.capturedId && (
        <ResultModal capturedId={state.capturedId} onClose={handleCloseResult} />
      )}
    </div>
  );
};

export default App; 