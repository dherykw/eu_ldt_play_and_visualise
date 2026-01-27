// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */

jest.mock('@babylonjs/core', () => {
  interface ObservableInstance {
    add: jest.Mock;
    notifyObservers: jest.Mock;
    hasObservers: jest.Mock;
  }
  const Observable = jest.fn().mockImplementation(function (this: ObservableInstance) {
    const observers: Array<{ callback: (data: unknown) => void }> = [];

    this.add = jest.fn((callback: (data: unknown) => void) => {
      observers.push({ callback });
    });

    this.notifyObservers = jest.fn((data: unknown) => {
      observers.forEach((observer) => observer.callback(data));
    });
    this.hasObservers = jest.fn(() => observers.length > 0);
  });

  interface Vector3Instance {
    x: number;
    y: number;
    z: number;
    clone: jest.Mock;
    equals: jest.Mock;
    normalize: jest.Mock;
    scale: jest.Mock;
    addInPlace: jest.Mock;
    subtractInPlace: jest.Mock;
    negate: jest.Mock;
    lengthSquared: jest.Mock;
    length: jest.Mock;
    add: jest.Mock;
    set: jest.Mock;
    copyFrom: jest.Mock;
    subtract: jest.Mock;
  }
  const Vector3Ctor = jest.fn().mockImplementation(function (
    this: Vector3Instance,
    x = 0,
    y = 0,
    z = 0,
  ) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.clone = jest.fn(() => new Vector3Ctor(this.x, this.y, this.z));
    this.equals = jest.fn(
      (other: Vector3Instance) => this.x === other.x && this.y === other.y && this.z === other.z,
    );

    this.normalize = jest.fn(function (this: Vector3Instance) {
      const length = Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
      if (length > 0) {
        this.x /= length;
        this.y /= length;
        this.z /= length;
      }
      return this;
    });

    this.scale = jest.fn(function (this: Vector3Instance, scalar: number) {
      return new Vector3Ctor(this.x * scalar, this.y * scalar, this.z * scalar);
    });

    this.addInPlace = jest.fn(function (this: Vector3Instance, other: Vector3Instance) {
      this.x += other.x;
      this.y += other.y;
      this.z += other.z;
      return this;
    });

    this.subtractInPlace = jest.fn(function (this: Vector3Instance, other: Vector3Instance) {
      this.x -= other.x;
      this.y -= other.y;
      this.z -= other.z;
      return this;
    });

    this.negate = jest.fn(function (this: Vector3Instance) {
      return new Vector3Ctor(-this.x, -this.y, -this.z);
    });

    this.lengthSquared = jest.fn(function (this: Vector3Instance) {
      return this.x * this.x + this.y * this.y + this.z * this.z;
    });

    this.length = jest.fn(function (this: Vector3Instance) {
      return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
    });

    this.add = jest.fn(function (this: Vector3Instance, other: Vector3Instance) {
      return new Vector3Ctor(this.x + other.x, this.y + other.y, this.z + other.z);
    });

    this.set = jest.fn(function (this: Vector3Instance, x: number, y: number, z: number) {
      this.x = x;
      this.y = y;
      this.z = z;
      return this;
    });

    this.copyFrom = jest.fn(function (this: Vector3Instance, source: Vector3Instance) {
      this.x = source.x;
      this.y = source.y;
      this.z = source.z;
      return this;
    });

    this.subtract = jest.fn(function (this: Vector3Instance, other: Vector3Instance) {
      return new Vector3Ctor(this.x - other.x, this.y - other.y, this.z - other.z);
    });
  }) as jest.Mock & {
    Forward: jest.Mock;
    Right: jest.Mock;
    Up: jest.Mock;
    Zero: jest.Mock;
    Distance: jest.Mock;
    Cross: jest.Mock;
    Lerp: jest.Mock;
  };
  Vector3Ctor.Forward = jest.fn(() => new Vector3Ctor(0, 0, 1));
  Vector3Ctor.Right = jest.fn(() => new Vector3Ctor(1, 0, 0));
  Vector3Ctor.Up = jest.fn(() => new Vector3Ctor(0, 1, 0));
  Vector3Ctor.Zero = jest.fn(() => new Vector3Ctor(0, 0, 0));
  Vector3Ctor.Distance = jest.fn((a: Vector3Instance, b: Vector3Instance) => {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const dz = a.z - b.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  });
  Vector3Ctor.Cross = jest.fn((a: Vector3Instance, b: Vector3Instance) => {
    return new Vector3Ctor(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
  });
  Vector3Ctor.Lerp = jest.fn((a: Vector3Instance, b: Vector3Instance, t: number) => {
    return new Vector3Ctor(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
  });
  interface QuaternionInstance {
    x: number;
    y: number;
    z: number;
    w: number;
  }
  const QuaternionCtor = jest.fn().mockImplementation(function (
    this: QuaternionInstance,
    x = 0,
    y = 0,
    z = 0,
    w = 1,
  ) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.w = w;
  }) as jest.Mock & {
    FromLookDirectionLH: jest.Mock;
    FromLookDirectionRH: jest.Mock;
    Slerp: jest.Mock;
    Identity: jest.Mock;
    FromEulerAngles: jest.Mock;
  };
  QuaternionCtor.FromLookDirectionLH = jest.fn(() => new QuaternionCtor(0, 0, 0, 1));
  QuaternionCtor.FromLookDirectionRH = jest.fn(() => new QuaternionCtor(0, 0, 0, 1));
  QuaternionCtor.Slerp = jest.fn((_a: QuaternionInstance, b: QuaternionInstance) => {
    return new QuaternionCtor(b.x, b.y, b.z, b.w);
  });
  QuaternionCtor.Identity = jest.fn(() => new QuaternionCtor(0, 0, 0, 1));
  QuaternionCtor.FromEulerAngles = jest.fn((x: number, y: number, z: number) => {
    return new QuaternionCtor(x, y, z, 1);
  });
  return {
    Engine: jest.fn().mockImplementation(() => ({
      runRenderLoop: jest.fn((callback: (deltaTime?: number) => void) => {
        callback();
      }),
      resize: jest.fn(),
      dispose: jest.fn(),
      getDeltaTime: jest.fn().mockReturnValue(16),
      getRenderWidth: jest.fn().mockReturnValue(800),
      getRenderHeight: jest.fn().mockReturnValue(600),
    })),

    Scene: jest.fn().mockImplementation(function (this: {
      onKeyboardObservable: unknown;
      getEngine: jest.Mock;
      render: jest.Mock;
      dispose: jest.Mock;
    }) {
      const self = this as {
        onKeyboardObservable: unknown;
        getEngine: jest.Mock;
        render: jest.Mock;
        dispose: jest.Mock;
      };
      self.onKeyboardObservable = new Observable();
      self.getEngine = jest.fn(() => ({
        getRenderingCanvas: jest.fn(() => document.createElement('canvas')),
      }));
      self.render = jest.fn();
      self.dispose = jest.fn();
    }),
    Logger: {
      LogLevels: 0,
      NoneLogLevel: 0,
    },
    Mesh: Object.assign(
      jest.fn().mockImplementation(function (this: unknown, name: string) {
        const self = this as {
          name: string;
          parent: unknown;
          material: unknown;
          position: Vector3Instance;
          metadata: unknown;
          dispose: jest.Mock;
          setEnabled: jest.Mock;
        };
        self.name = name;
        self.parent = null;
        self.material = null;
        self.position = new Vector3Ctor(0, 0, 0);
        self.metadata = null;
        self.dispose = jest.fn();
        self.setEnabled = jest.fn();
        return self;
      }),
      {
        BILLBOARDMODE_Y: 2,
      },
    ),
    TransformNode: jest.fn().mockImplementation(() => ({
      position: { set: jest.fn(), x: 0, y: 0, z: 0 },
      scaling: {
        x: 1,
        y: 1,
        z: 1,
        setAll: jest.fn(function (this: { x: number; y: number; z: number }, value: number) {
          this.x = value;
          this.y = value;
          this.z = value;
        }),
      },
      rotationQuaternion: null,
      isDisposed: jest.fn(() => false),
      dispose: jest.fn(),
    })),

    UniversalCamera: jest.fn().mockImplementation(function (
      this: unknown,
      name: string,

      position: Vector3Instance | undefined,
    ) {
      const self = this as {
        name: string;
        position: Vector3Instance;
        angularSensibility: number;
        minZ: number;
        maxZ: number;
        attachControl: jest.Mock;
        detachControl: jest.Mock;
        getDirection: jest.Mock;
        keysUp: unknown[];
        keysDown: unknown[];
        keysLeft: unknown[];
        keysRight: unknown[];
      };
      self.name = name;
      self.position = position ?? new Vector3Ctor(0, 0, 0);
      self.position.clone = jest.fn(
        () => new Vector3Ctor(self.position.x, self.position.y, self.position.z),
      );
      self.angularSensibility = 1000;
      self.minZ = 0.1;
      self.maxZ = 10000;
      self.attachControl = jest.fn();
      self.detachControl = jest.fn();

      self.getDirection = jest.fn((direction: Vector3Instance) => direction);
      self.keysUp = [];
      self.keysDown = [];
      self.keysLeft = [];
      self.keysRight = [];
    }),
    Vector3: Vector3Ctor,
    Quaternion: QuaternionCtor,
    KeyboardEventTypes: {
      KEYDOWN: 1,
      KEYUP: 2,
    },
    Observable,
    MeshBuilder: {
      CreateGround: jest.fn(() => ({
        dispose: jest.fn(),
        position: { x: 0, y: 0, z: 0 },
        material: null,
        receiveShadows: false,
        isPickable: true,
      })),
      CreateBox: jest.fn(() => ({
        material: null,
        infiniteDistance: false,
        receiveShadows: false,
        isPickable: true,
        setEnabled: jest.fn(),
        dispose: jest.fn(),
      })),
      CreatePlane: jest.fn((name: string) => ({
        name,
        billboardMode: 0,
        isPickable: true,
        position: {
          set: jest.fn(),
          clone: jest.fn(function (this: Vector3Instance) {
            return new Vector3Ctor(this.x, this.y, this.z);
          }),
          x: 0,
          y: 0,
          z: 0,
        },
        parent: null,
        renderingGroupId: 0,
        alwaysSelectAsActiveMesh: false,
        material: null,
        actionManager: null,
        setEnabled: jest.fn(),
        dispose: jest.fn(),
      })),
      CreateSphere: jest.fn(() => ({
        position: {
          set: jest.fn(),
          clone: jest.fn(function (this: Vector3Instance) {
            return new Vector3Ctor(this.x, this.y, this.z);
          }),
          x: 0,
          y: 0,
          z: 0,
        },
        parent: null,
        material: null,
        metadata: null,
        dispose: jest.fn(),
      })),
    },
    StandardMaterial: jest.fn(function (this: unknown, name: string) {
      const self = this as {
        name: string;
        specularColor: { r: number; g: number; b: number; set: jest.Mock };
        diffuseColor: { r: number; g: number; b: number; set: jest.Mock };
        emissiveColor: { r: number; g: number; b: number; set: jest.Mock };
        emissiveFresnelParameters: null;
        backFaceCulling: boolean;
        disableLighting: boolean;
        useAlphaFromDiffuseTexture: boolean;
        fogEnabled: boolean;
        disableDepthWrite: boolean;
        diffuseTexture: unknown;
        emissiveTexture: unknown;
        opacityTexture: unknown;
        alpha: number;
        transparencyMode: number | null;
        dispose: jest.Mock;
        forceCompilationAsync: jest.Mock;
      };
      self.name = name;
      self.specularColor = {
        r: 0,
        g: 0,
        b: 0,
        set: jest.fn((r, g, b) => {
          self.specularColor.r = r;
          self.specularColor.g = g;
          self.specularColor.b = b;
        }),
      };
      self.diffuseColor = {
        r: 1,
        g: 1,
        b: 1,
        set: jest.fn((r, g, b) => {
          self.diffuseColor.r = r;
          self.diffuseColor.g = g;
          self.diffuseColor.b = b;
        }),
      };
      self.emissiveColor = {
        r: 0,
        g: 0,
        b: 0,
        set: jest.fn((r, g, b) => {
          self.emissiveColor.r = r;
          self.emissiveColor.g = g;
          self.emissiveColor.b = b;
        }),
      };
      self.emissiveFresnelParameters = null;
      self.backFaceCulling = true;
      self.disableLighting = false;
      self.useAlphaFromDiffuseTexture = false;
      self.fogEnabled = true;
      self.disableDepthWrite = false;
      self.diffuseTexture = null;
      self.emissiveTexture = null;
      self.opacityTexture = null;
      self.alpha = 1;
      self.transparencyMode = null;
      self.dispose = jest.fn();
      self.forceCompilationAsync = jest.fn(() => Promise.resolve());
    }),
    Material: Object.assign(jest.fn(), {
      MATERIAL_ALPHABLEND: 2,
      TextureDirtyFlag: 1,
      MiscDirtyFlag: 16,
    }),
    Color3: Object.assign(
      jest.fn(function (this: unknown, r: number, g: number, b: number) {
        const self = this as {
          r: number;
          g: number;
          b: number;
          clone: jest.Mock;
          scale: jest.Mock;
        };
        self.r = r;
        self.g = g;
        self.b = b;
        const Color3Ctor = jest.fn(function (this: unknown, r2: number, g2: number, b2: number) {
          const s = this as { r: number; g: number; b: number; clone: jest.Mock; scale: jest.Mock };
          s.r = r2;
          s.g = g2;
          s.b = b2;
          s.clone = jest.fn(() => new Color3Ctor(r2, g2, b2));
          s.scale = jest.fn((sc: number) => new Color3Ctor(r2 * sc, g2 * sc, b2 * sc));
        });
        self.clone = jest.fn(() => new Color3Ctor(r, g, b));
        self.scale = jest.fn(
          (scalar: number) => new Color3Ctor(r * scalar, g * scalar, b * scalar),
        );
      }),
      {
        Black: jest.fn(() => ({ r: 0, g: 0, b: 0 })),
        FromHexString: jest.fn((_hex: string) => {
          const Color3Ctor = jest.fn(function (this: unknown, r2: number, g2: number, b2: number) {
            const s = this as {
              r: number;
              g: number;
              b: number;
              clone: jest.Mock;
              scale: jest.Mock;
            };
            s.r = r2;
            s.g = g2;
            s.b = b2;
            s.clone = jest.fn(() => new Color3Ctor(r2, g2, b2));
            s.scale = jest.fn((sc: number) => new Color3Ctor(r2 * sc, g2 * sc, b2 * sc));
          });
          return new Color3Ctor(0.5, 0.5, 0.5);
        }),
      },
    ),
    Color4: jest.fn(function (this: unknown, r: number, g: number, b: number, a: number) {
      const self = this as {
        r: number;
        g: number;
        b: number;
        a: number;
        clone: jest.Mock;
      };
      self.r = r;
      self.g = g;
      self.b = b;
      self.a = a;
      self.clone = jest.fn(() => {
        const Color4Ctor = jest.fn(function (
          this: unknown,
          r2: number,
          g2: number,
          b2: number,
          a2: number,
        ) {
          const s = this as { r: number; g: number; b: number; a: number; clone: jest.Mock };
          s.r = r2;
          s.g = g2;
          s.b = b2;
          s.a = a2;
          s.clone = jest.fn(() => new Color4Ctor(r2, g2, b2, a2));
        });
        return new Color4Ctor(r, g, b, a);
      });
    }),
    DynamicTexture: jest.fn(function (
      this: unknown,
      name: string,
      _options: unknown,
      _scene: unknown,
    ) {
      const self = this as {
        name: string;
        hasAlpha: boolean;
        drawText: jest.Mock;
        getContext: jest.Mock;
        update: jest.Mock;
        updateSamplingMode: jest.Mock;
        dispose: jest.Mock;
        vScale: number;
        vOffset: number;
      };
      self.name = name;
      self.hasAlpha = false;
      self.drawText = jest.fn();
      self.getContext = jest.fn(() => ({
        clearRect: jest.fn(),
        drawImage: jest.fn(),
        fillRect: jest.fn(),
        fillStyle: '',
        fillText: jest.fn(),
        measureText: jest.fn(() => ({ width: 100 })),
        font: '',
        textAlign: 'left',
        textBaseline: 'top',
        strokeStyle: '',
        strokeRect: jest.fn(),
        lineWidth: 1,
        beginPath: jest.fn(),
        moveTo: jest.fn(),
        lineTo: jest.fn(),
        arcTo: jest.fn(),
        closePath: jest.fn(),
        fill: jest.fn(),
        stroke: jest.fn(),
        save: jest.fn(),
        restore: jest.fn(),
        quadraticCurveTo: jest.fn(),
      }));
      self.update = jest.fn();
      self.updateSamplingMode = jest.fn();
      self.dispose = jest.fn();
      self.vScale = 1;
      self.vOffset = 0;
    }),
    VertexBuffer: {
      PositionKind: 'position',
      NormalKind: 'normal',
    },
    VertexData: Object.assign(
      jest.fn().mockImplementation(function (this: unknown) {
        const self = this as {
          positions: number[] | null;
          indices: number[] | null;
          normals: number[];
          applyToMesh: jest.Mock;
        };
        self.positions = null;
        self.indices = null;
        self.normals = [];
        self.applyToMesh = jest.fn();
        return self;
      }),
      {
        ComputeNormals: jest.fn((positions: number[], _indices: number[], normals: number[]) => {
          for (let i = 0; i < positions.length / 3; i++) {
            normals.push(0, 1, 0);
          }
        }),
      },
    ),
    Texture: Object.assign(
      jest.fn(function (
        this: unknown,
        url: string,
        scene: unknown,
        noMipmap?: boolean,
        invertY?: boolean,
        samplingMode?: number,
      ) {
        const self = this as {
          url: string;
          scene: unknown;
          noMipmap: boolean;
          invertY: boolean;
          samplingMode: number;
        };
        self.url = url;
        self.scene = scene;
        self.noMipmap = noMipmap ?? true;
        self.invertY = invertY ?? false;
        self.samplingMode = samplingMode ?? 1;
      }),
      {
        NEAREST_SAMPLINGMODE: 1,
        TRILINEAR_SAMPLINGMODE: 3,
        SKYBOX_MODE: 5,
      },
    ),
    FresnelParameters: jest.fn(function (
      this: unknown,
      params: Record<string, unknown> | undefined,
    ) {
      const self = this as {
        isEnabled: boolean;
        leftColor: unknown;
        rightColor: unknown;
        bias: unknown;
        power: unknown;
      };
      self.isEnabled = (params?.isEnabled as boolean) ?? false;
      self.leftColor = params?.leftColor;
      self.rightColor = params?.rightColor;
      self.bias = params?.bias;
      self.power = params?.power;
    }),
    ActionManager: Object.assign(
      jest.fn().mockImplementation(function (this: unknown) {
        const self = this as {
          registerAction: jest.Mock;
        };
        self.registerAction = jest.fn();
        return self;
      }),
      {
        OnPointerOverTrigger: 8,
        OnPointerOutTrigger: 9,
        OnPickTrigger: 1,
      },
    ),
    ExecuteCodeAction: jest.fn().mockImplementation(function (
      this: unknown,
      trigger: number,
      executeFn: () => void,
    ) {
      const self = this as {
        trigger: number;
        _executeFn: () => void;
      };
      self.trigger = trigger;
      self._executeFn = executeFn;
      return self;
    }),
    HemisphericLight: jest.fn().mockImplementation(function (
      this: unknown,
      _name: string,
      _direction: unknown,
      _scene: unknown,
    ) {
      const self = this as {
        intensity: number;
        setEnabled: jest.Mock;
      };
      self.intensity = 1;
      self.setEnabled = jest.fn();
      return self;
    }),
    DirectionalLight: jest.fn().mockImplementation(function (
      this: unknown,
      _name: string,
      _direction: unknown,
      _scene: unknown,
    ) {
      const self = this as {
        intensity: number;
        position: { x: number; y: number; z: number };
        setEnabled: jest.Mock;
      };
      self.intensity = 1;
      self.position = { x: 0, y: 0, z: 0 };
      self.setEnabled = jest.fn();
      return self;
    }),
    CubeTexture: Object.assign(jest.fn(), {
      CreateFromImages: jest.fn().mockImplementation((_images: unknown, _scene: unknown) => {
        return {
          coordinatesMode: 0,
          onLoadObservable: {
            add: jest.fn(),
          },
          onErrorObservable: {
            add: jest.fn(),
          },
          isReady: jest.fn(() => false),
          isBlocking: false,
        };
      }),
    }),
  };
});

jest.mock('@babylonjs/core/XR/webXRDefaultExperience', () => ({
  WebXRDefaultExperience: {
    CreateAsync: jest.fn(),
  },
}));

jest.mock('@babylonjs/gui', () => ({
  AdvancedDynamicTexture: {
    CreateFullscreenUI: jest.fn(),
    CreateForMesh: jest.fn(() => ({
      addControl: jest.fn(),
      dispose: jest.fn(),
    })),
  },
  TextBlock: jest.fn().mockImplementation(function (this: unknown) {
    const self = this as {
      text: string;
      color: string;
      fontSize: number;
      textWrapping: boolean;
    };
    self.text = '';
    self.color = '#ffffff';
    self.fontSize = 64;
    self.textWrapping = false;
    return self;
  }),
}));

jest.mock('@babylonjs/core/XR/webXRFeaturesManager', () => ({
  WebXRFeatureName: {
    DOM_OVERLAY: 'xr-dom-overlay',
    HAND_TRACKING: 'xr-hand-tracking',
    HIT_TEST: 'xr-hit-test',
    BACKGROUND_REMOVER: 'xr-background-remover',
    ANCHOR_SYSTEM: 'xr-anchor-system',
  },
}));

jest.mock('@babylonjs/core/XR/features/WebXRDOMOverlay', () => ({}));

jest.mock('../../../src/i18n', () => ({
  __esModule: true,
  i18n: {
    t: jest.fn((key: string) => key),
    on: jest.fn(),
    off: jest.fn(),
    language: 'en',
    changeLanguage: jest.fn(),
  },
  default: {
    t: jest.fn((key: string) => key),
    on: jest.fn(),
    off: jest.fn(),
    language: 'en',
    changeLanguage: jest.fn(),
  },
}));
