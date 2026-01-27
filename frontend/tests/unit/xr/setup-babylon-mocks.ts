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
  }) as jest.Mock & {
    Forward: jest.Mock;
    Right: jest.Mock;
    Up: jest.Mock;
    Zero: jest.Mock;
    Distance: jest.Mock;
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
    Mesh: jest.fn(),
    TransformNode: jest.fn().mockImplementation(() => ({
      position: { set: jest.fn(), x: 0, y: 0, z: 0 },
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
      CreatePlane: jest.fn(() => ({
        billboardMode: 0,
        isPickable: true,
        position: { set: jest.fn(), x: 0, y: 0, z: 0 },
        setEnabled: jest.fn(),
        dispose: jest.fn(),
      })),
    },
    StandardMaterial: jest.fn(function (this: unknown, name: string) {
      const self = this as {
        name: string;
        specularColor: { r: number; g: number; b: number };
        diffuseColor: { r: number; g: number; b: number };
        emissiveColor: { r: number; g: number; b: number };
        emissiveFresnelParameters: null;
      };
      self.name = name;
      self.specularColor = { r: 0, g: 0, b: 0 };
      self.diffuseColor = { r: 1, g: 1, b: 1 };
      self.emissiveColor = { r: 0, g: 0, b: 0 };
      self.emissiveFresnelParameters = null;
    }),
    Color3: Object.assign(
      jest.fn(function (this: unknown, r: number, g: number, b: number) {
        const self = this as { r: number; g: number; b: number };
        self.r = r;
        self.g = g;
        self.b = b;
      }),
      {
        Black: jest.fn(() => ({ r: 0, g: 0, b: 0 })),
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
