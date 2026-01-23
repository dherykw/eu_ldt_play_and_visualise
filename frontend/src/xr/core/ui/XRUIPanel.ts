/* eslint-disable */

import {
  Scene,
  StandardMaterial,
  Mesh,
  MeshBuilder,
  Vector3,
  DynamicTexture,
  Quaternion,
} from '@babylonjs/core';
import { XRUITheme } from './XRUITheme';
import { ButtonFactory, type ButtonResult } from './ButtonFactory';


export default class XRUIPanel {
  private scene: Scene;
  private badgeContainer: Mesh | null = null;
  private badgeButton: ButtonResult | null = null;
  private panelContainer: Mesh | null = null;
  private panelBackgroundMesh: Mesh | null = null;
  private propertiesTexture: DynamicTexture | null = null;
  private closeButtonResult: ButtonResult | null = null;
  private scrollUpButtonResult: ButtonResult | null = null;
  private scrollDownButtonResult: ButtonResult | null = null;

  private panelExpanded = false;
  public onClose: (() => void) | null = null;
  private currentProperties: GeoJSON.GeoJsonProperties | null = null;
  private scrollIndex = 0;
  private itemsPerPage = 5;

  
  private targetPosition: Vector3 | null = null;
  private targetRotation: Quaternion | null = null;
  private smoothingFactor = 0.15; 

  
  public onButton1Pressed: (() => void) | null = null;

  constructor(scene: Scene) {
    this.scene = scene;
    this.createBadge();
    this.createPanel();
  }

  
  private createBadge(): void {
    this.badgeContainer = new Mesh('badgeContainer', this.scene);
    this.badgeContainer.billboardMode = Mesh.BILLBOARDMODE_NONE;
    this.badgeContainer.rotation.x = -Math.PI / 2;

    this.badgeButton = ButtonFactory.createButton(this.scene, {
      id: 'badgeButton',
      position: { x: 0, y: 0, z: 0 },
      onClick: () => {
                this.onButton1Pressed?.();
        this.togglePanel();
      },
    });

    if (this.badgeButton) {
      this.badgeButton.mesh.parent = this.badgeContainer;
      this.badgeButton.mesh.scaling.x = 0.08 / XRUITheme.sizes.button;
      this.badgeButton.mesh.scaling.y = 0.08 / XRUITheme.sizes.button;
    }
  }

  
  private createPanel(): void {
    const panelWidth = 0.9;
    const panelHeight = 1.0;
    const buttonSize = 0.08;
    const borderWidth = 0.02; 

    this.panelContainer = new Mesh('xrPanelContainer', this.scene);
    
    this.panelContainer.setEnabled(false);

    
    this.panelBackgroundMesh = MeshBuilder.CreatePlane(
      'panelBg',
      { width: panelWidth + borderWidth, height: panelHeight + borderWidth },
      this.scene,
    );

    const bgMat = new StandardMaterial('panelBgMat', this.scene);
    bgMat.diffuseColor.set(0.08, 0.08, 0.08);
    bgMat.emissiveColor.set(0.08, 0.08, 0.08);
    bgMat.disableDepthWrite = true;
    this.panelBackgroundMesh.material = bgMat;
    this.panelBackgroundMesh.isPickable = false;
    this.panelBackgroundMesh.position.set(0, 0, 0); 
    this.panelBackgroundMesh.renderingGroupId = 1;
    this.panelBackgroundMesh.parent = this.panelContainer;

    
    
    const textureWidth = 1024;
    const textureHeight = 1536;
    this.propertiesTexture = new DynamicTexture('propertiesTexture', textureWidth);

    const textMat = new StandardMaterial('textMat', this.scene);
    textMat.emissiveTexture = this.propertiesTexture;
    textMat.disableDepthWrite = true;

    
    const textMesh = MeshBuilder.CreatePlane(
      'propertiesPanel',
      { width: panelWidth, height: panelHeight },
      this.scene,
    );
    textMesh.material = textMat;
    textMesh.isPickable = false;
    textMesh.position.set(0, 0, 0); 
    textMesh.renderingGroupId = 2;
    textMesh.parent = this.panelContainer;

    
    this.closeButtonResult = ButtonFactory.createButton(this.scene, {
      id: 'closeButton',
      position: {
        x: panelWidth / 2 - buttonSize / 2 - 0.015,
        y: panelHeight / 2 - buttonSize / 2 - 0.015,
        z: 0.02,
      },
      onClick: () => {
                this.togglePanel();
      },
    });
    if (this.closeButtonResult) {
      this.closeButtonResult.mesh.scaling.set(0.5, 0.5, 1);
      this.closeButtonResult.mesh.renderingGroupId = 2;
      this.closeButtonResult.mesh.parent = this.panelContainer;
    }

    
    this.scrollUpButtonResult = ButtonFactory.createButton(this.scene, {
      id: 'scrollUpButton',
      position: {
        x: -panelWidth / 2 + 0.06,
        y: -panelHeight / 2 + 0.05,
        z: 0.02,
      },
      onClick: () => {
        this.scrollUp();
      },
    });
    if (this.scrollUpButtonResult) {
      this.scrollUpButtonResult.mesh.scaling.set(0.35, 0.35, 1);
      this.scrollUpButtonResult.mesh.renderingGroupId = 2;
      this.scrollUpButtonResult.mesh.parent = this.panelContainer;
    }

    
    this.scrollDownButtonResult = ButtonFactory.createButton(this.scene, {
      id: 'scrollDownButton',
      position: {
        x: panelWidth / 2 - 0.06,
        y: -panelHeight / 2 + 0.05,
        z: 0.02,
      },
      onClick: () => {
        this.scrollDown();
      },
    });
    if (this.scrollDownButtonResult) {
      this.scrollDownButtonResult.mesh.scaling.set(0.35, 0.35, 1);
      this.scrollDownButtonResult.mesh.renderingGroupId = 2;
      this.scrollDownButtonResult.mesh.parent = this.panelContainer;
    }
  }

  
  public setFeatureProperties(properties: GeoJSON.GeoJsonProperties | null): void {
    this.currentProperties = properties;
    this.scrollIndex = 0;

    if (!properties) {
      this.renderEmptyPanel();
      return;
    }

    this.renderPropertiesPanel();
  }

  
  private renderPropertiesPanel(): void {
    if (!this.propertiesTexture || !this.currentProperties) return;

    const ctx = this.propertiesTexture.getContext();
    const textureWidth = 1024;
    const textureHeight = 1536;

    
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    
    const gradient = ctx.createLinearGradient(0, 0, 0, textureHeight);
    gradient.addColorStop(0, '#fafafa');
    gradient.addColorStop(1, '#f0f0f0');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, textureWidth, textureHeight);

    
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(0, 0, textureWidth, 8);

    
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 90px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Details', 50, 30);

    
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(50, 130);
    ctx.lineTo(textureWidth - 50, 130);
    ctx.stroke();

    
    ctx.fillStyle = '#6b7280';
    ctx.font = '60px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Map elements', 55, 160);

    
    ctx.fillStyle = '#f9fafb';
    ctx.fillRect(40, 240, textureWidth - 80, 90);

    
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 62px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Property', 60, 260);

    ctx.textAlign = 'right';
    ctx.fillText('Value', textureWidth - 60, 260);
    ctx.textAlign = 'left';

    
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(50, 340);
    ctx.lineTo(textureWidth - 50, 340);
    ctx.stroke();

    
    const entries = Object.entries(this.currentProperties)
      .filter(([, value]) => value !== null && value !== undefined)
      .map(([key, value]) => ({
        key,
        value: String(value),
      }));

    const visibleEntries = entries.slice(
      this.scrollIndex * this.itemsPerPage,
      (this.scrollIndex + 1) * this.itemsPerPage,
    );

    
    let yOffset = 380;
    const rowHeight = 105;
    const maxKeyLength = 18;
    const maxValueLength = 22;
    const rowPaddingY = 15;

    visibleEntries.forEach((entry, index) => {
      const rowY = yOffset - 30;
      const rowEndY = rowY + rowHeight;

      
      if (index % 2 === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(40, rowY, textureWidth - 80, rowHeight);
      } else {
        ctx.fillStyle = '#f9fafb';
        ctx.fillRect(40, rowY, textureWidth - 80, rowHeight);
      }

      
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(50, rowEndY);
      ctx.lineTo(textureWidth - 50, rowEndY);
      ctx.stroke();

      
      ctx.fillStyle = '#374151';
      ctx.font = 'bold 58px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const displayKey =
        entry.key.length > maxKeyLength ? entry.key.substring(0, maxKeyLength) + '...' : entry.key;
      ctx.fillText(displayKey, 60, rowY + rowHeight / 2);

      
      ctx.fillStyle = '#1f2937';
      ctx.font = '58px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      const displayValue =
        entry.value.length > maxValueLength
          ? entry.value.substring(0, maxValueLength) + '...'
          : entry.value;
      ctx.fillText(displayValue, textureWidth - 60, rowY + rowHeight / 2);

      yOffset += rowHeight;
    });

    
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(50, yOffset - 30);
    ctx.lineTo(textureWidth - 50, yOffset - 30);
    ctx.stroke();

    
    const paginationY = yOffset + 30;

    
    ctx.fillStyle = '#f9fafb';
    ctx.fillRect(40, paginationY - 20, textureWidth - 80, 120);

    
    const totalCount = entries.length;
    const startIdx = this.scrollIndex * this.itemsPerPage + 1;
    const endIdx = Math.min((this.scrollIndex + 1) * this.itemsPerPage, totalCount);
    ctx.fillStyle = '#6b7280';
    ctx.font = '54px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${startIdx}-${endIdx} of ${totalCount}`, textureWidth / 2, paginationY + 30);

    
    if (totalCount > this.itemsPerPage) {
      ctx.fillStyle = '#9ca3af';
      ctx.font = '42px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
      const hasNext = this.scrollIndex < Math.ceil(totalCount / this.itemsPerPage) - 1;
      const hasPrev = this.scrollIndex > 0;
      const navText = [hasPrev && '◀', '‖', hasNext && '▶'].filter(Boolean).join(' ');
      ctx.fillText(navText, textureWidth / 2, paginationY + 85);
    }

    this.propertiesTexture.update();
  }

  
  private renderEmptyPanel(): void {
    if (!this.propertiesTexture) return;

    const ctx = this.propertiesTexture.getContext();
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, 1024, 1536);

    ctx.fillStyle = '#888888';
    ctx.font = '48px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('No properties selected', 512, 768);

    this.propertiesTexture.update();
  }

  
  private scrollUp(): void {
    if (this.scrollIndex > 0) {
      this.scrollIndex--;
      this.renderPropertiesPanel();
    }
  }

  
  private scrollDown(): void {
    if (!this.currentProperties) return;

    const entries = Object.entries(this.currentProperties).filter(
      ([, value]) => value !== null && value !== undefined,
    );
    const totalPages = Math.ceil(entries.length / this.itemsPerPage);

    if (this.scrollIndex < totalPages - 1) {
      this.scrollIndex++;
      this.renderPropertiesPanel();
    }
  }

  
  public togglePanel(): boolean {
    const wasExpanded = this.panelExpanded;
    this.panelExpanded = !this.panelExpanded;
    if (this.panelContainer) {
      this.panelContainer.setEnabled(this.panelExpanded);
    }
    if (wasExpanded && !this.panelExpanded) {
      this.onClose?.();
    }
    return this.panelExpanded;
  }

  
  public setPanelVisible(visible: boolean): void {
    const wasExpanded = this.panelExpanded;
    this.panelExpanded = visible;
    if (this.panelContainer) {
      this.panelContainer.setEnabled(visible);
    }
    if (wasExpanded && !visible) {
      this.onClose?.();
    }
  }

  public setEnabled(enabled: boolean): void {
    if (this.badgeContainer) {
      this.badgeContainer.setEnabled(enabled);
    }
    if (!enabled) {
      this.setPanelVisible(false);
    }
  }

  
  public setBadgeAnchorPosition(position: Vector3): void {
    if (this.badgeContainer) {
      this.badgeContainer.position.copyFrom(position);
    }
  }

  
  public getBadgeMesh(): Mesh | null {
    return this.badgeContainer;
  }

  
  public updateFromCamera(cameraPos: Vector3, cameraForward: Vector3): void {
    if (!this.panelContainer) return;

    const forward = cameraForward.clone();
    forward.y = 0;
    if (forward.lengthSquared() < 1e-4) {
      forward.set(0, 0, 1);
    }
    forward.normalize();

    
    const right = Vector3.Cross(Vector3.Up(), forward).normalize();

    
    const panelOffset = new Vector3(0, -0.15, 0);
    const lateralOffset = right.scale(-0.8);
    const depthOffset = forward.scale(1.3);
    const panelPos = cameraPos.clone().add(depthOffset).add(lateralOffset).add(panelOffset);

    
    const currentPos = this.panelContainer.position.clone();
    const smoothPos = Vector3.Lerp(currentPos, panelPos, this.smoothingFactor);
    this.panelContainer.position.copyFrom(smoothPos);

    
    
    const yawAngle = Math.atan2(forward.x, forward.z);
    const targetRotation = Quaternion.RotationAxis(Vector3.Up(), yawAngle);

    
    if (this.panelContainer.rotationQuaternion) {
      const smoothRotation = Quaternion.Slerp(
        this.panelContainer.rotationQuaternion,
        targetRotation,
        this.smoothingFactor,
      );
      this.panelContainer.rotationQuaternion = smoothRotation;
    } else {
      this.panelContainer.rotationQuaternion = targetRotation;
    }
  }

  
  public dispose(): void {
    if (this.propertiesTexture) {
      this.propertiesTexture.dispose();
      this.propertiesTexture = null;
    }
    if (this.panelContainer) {
      this.panelContainer.dispose();
      this.panelContainer = null;
    }
    if (this.badgeContainer) {
      this.badgeContainer.dispose();
      this.badgeContainer = null;
    }
  }
}
