import {
  Scene,
  Mesh,
  MeshBuilder,
  StandardMaterial,
  ActionManager,
  ExecuteCodeAction,
} from '@babylonjs/core';
import { XRUITheme, type XRUIThemeConfig } from './XRUITheme';

export interface ButtonConfig {
  id: string;
  position: { x: number; y: number; z: number };
  onHoverEnter?: () => void;
  onHoverExit?: () => void;
  onClick?: () => void;
  theme?: XRUIThemeConfig;
}

export interface ButtonResult {
  mesh: Mesh;
  material: StandardMaterial;
  updateColors: (state: 'normal' | 'hover' | 'active') => void;
}

export class ButtonFactory {
  static createButton(scene: Scene, config: ButtonConfig): ButtonResult {
    const theme = config.theme ?? XRUITheme;

    // Create flat plane mesh instead of 3D box for clean 2D appearance
    const mesh = MeshBuilder.CreatePlane(config.id, { size: theme.sizes.button }, scene);
    mesh.position.set(config.position.x, config.position.y, config.position.z);
    mesh.isPickable = true;

    // Create material
    const material = new StandardMaterial(`${config.id}Mat`, scene);
    material.diffuseColor = theme.colors.button.normal.diffuse.clone();
    material.emissiveColor = theme.colors.button.normal.emissive.clone();
    mesh.material = material;

    // Helper function to update colors
    const updateColors = (state: 'normal' | 'hover' | 'active') => {
      const colorState = theme.colors.button[state];
      material.diffuseColor = colorState.diffuse.clone();
      material.emissiveColor = colorState.emissive.clone();
    };

    // Setup action manager
    mesh.actionManager = new ActionManager(scene);

    // Hover enter
    mesh.actionManager.registerAction(
      new ExecuteCodeAction(ActionManager.OnPointerOverTrigger, () => {
        updateColors('hover');
        config.onHoverEnter?.();
      }),
    );

    // Hover exit
    mesh.actionManager.registerAction(
      new ExecuteCodeAction(ActionManager.OnPointerOutTrigger, () => {
        updateColors('normal');
        config.onHoverExit?.();
      }),
    );

    // Click
    mesh.actionManager.registerAction(
      new ExecuteCodeAction(ActionManager.OnPickTrigger, () => {
        updateColors('active');
        setTimeout(() => {
          updateColors('normal');
        }, theme.timing.clickFeedback);
        config.onClick?.();
      }),
    );

    return { mesh, material, updateColors };
  }
}
