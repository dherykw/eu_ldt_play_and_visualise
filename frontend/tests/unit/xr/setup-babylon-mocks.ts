// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
jest.mock('@babylonjs/core', () => {
  const Observable = jest.fn().mockImplementation(function (this: any) {
    const observers: Array<{ callback: (data: any) => void }> = [];

    this.add = jest.fn((callback: any) => {
      observers.push({ callback });
    });

    this.notifyObservers = jest.fn((data: any) => {
      observers.forEach((observer) => observer.callback(data));
    });
    this.hasObservers = jest.fn(() => observers.length > 0);
  });

  const Vector3Ctor = jest.fn().mockImplementation(function (this: any, x = 0, y = 0, z = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.clone = jest.fn(() => new Vector3Ctor(this.x, this.y, this.z));
    this.equals = jest.fn(
      (other: any) => this.x === other.x && this.y === other.y && this.z === other.z,
    );

    this.normalize = jest.fn(function (this: any) {
      const length = Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
      if (length > 0) {
        this.x /= length;
        this.y /= length;
        this.z /= length;
      }
      return this;
    });

    this.scale = jest.fn(function (this: any, scalar: number) {
      return new Vector3Ctor(this.x * scalar, this.y * scalar, this.z * scalar);
    });

    this.addInPlace = jest.fn(function (this: any, other: any) {
      this.x += other.x;
      this.y += other.y;
      this.z += other.z;
      return this;
    });

    this.subtractInPlace = jest.fn(function (this: any, other: any) {
      this.x -= other.x;
      this.y -= other.y;
      this.z -= other.z;
      return this;
    });
  }) as any;
  Vector3Ctor.Forward = jest.fn(() => new Vector3Ctor(0, 0, 1));
  Vector3Ctor.Right = jest.fn(() => new Vector3Ctor(1, 0, 0));
  Vector3Ctor.Up = jest.fn(() => new Vector3Ctor(0, 1, 0));

  return {
    Engine: jest.fn().mockImplementation(() => ({
      runRenderLoop: jest.fn((callback: (deltaTime?: number) => void) => {
        callback();
      }),
      resize: jest.fn(),
      dispose: jest.fn(),
      getDeltaTime: jest.fn().mockReturnValue(16),
    })),

    Scene: jest.fn().mockImplementation(function (this: any) {
      this.onKeyboardObservable = new Observable();
      this.getEngine = jest.fn(() => ({
        getRenderingCanvas: jest.fn(() => document.createElement('canvas')),
      }));
      this.render = jest.fn();
      this.dispose = jest.fn();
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
      this: any,
      name: string,

      position: any,
    ) {
      this.name = name;
      this.position = position ?? new Vector3Ctor(0, 0, 0);
      this.position.clone = jest.fn(
        () => new Vector3Ctor(this.position.x, this.position.y, this.position.z),
      );
      this.angularSensibility = 1000;
      this.minZ = 0.1;
      this.maxZ = 10000;
      this.attachControl = jest.fn();
      this.detachControl = jest.fn();

      this.getDirection = jest.fn((direction: any) => direction);
      this.keysUp = [];
      this.keysDown = [];
      this.keysLeft = [];
      this.keysRight = [];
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
    },
    StandardMaterial: jest.fn(function (this: any, name: string) {
      this.name = name;
      this.specularColor = { r: 0, g: 0, b: 0 };
      this.diffuseColor = { r: 1, g: 1, b: 1 };
      this.emissiveColor = { r: 0, g: 0, b: 0 };
      this.emissiveFresnelParameters = null;
    }),
    Color3: jest.fn(function (this: any, r: number, g: number, b: number) {
      this.r = r;
      this.g = g;
      this.b = b;
    }),
    FresnelParameters: jest.fn(function (this: any, params: any) {
      this.isEnabled = params?.isEnabled ?? false;
      this.leftColor = params?.leftColor;
      this.rightColor = params?.rightColor;
      this.bias = params?.bias;
      this.power = params?.power;
    }),
  };
});

jest.mock('@babylonjs/core/XR/webXRDefaultExperience', () => ({
  WebXRDefaultExperience: {
    CreateAsync: jest.fn(),
  },
}));
