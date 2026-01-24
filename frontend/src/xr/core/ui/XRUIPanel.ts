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
import { i18n } from '../../../i18n';


export default class XRUIPanel {
  private scene: Scene;
  private badgeContainer: Mesh | null = null;
  private badgeButton: ButtonResult | null = null;
  private panelContainer: Mesh | null = null;
  private panelBackgroundMesh: Mesh | null = null;
  private panelTextMesh: Mesh | null = null;
  private panelHitMesh: Mesh | null = null;
  private propertiesTexture: DynamicTexture | null = null;
  private closeButtonResult: ButtonResult | null = null;
  private scrollUpButtonResult: ButtonResult | null = null;
  private scrollDownButtonResult: ButtonResult | null = null;

  private panelExpanded = false;
  public onClose: (() => void) | null = null;
  private currentProperties: GeoJSON.GeoJsonProperties | null = null;
  private scrollIndex = 0;
  private itemsPerPage = 10;

  private smoothingFactor = 0.15; 

  private readonly handleLanguageChange = () => {
    if (this.currentProperties) {
      this.renderPropertiesPanel();
    } else {
      this.renderEmptyPanel();
    }
  };

  
  public onButton1Pressed: (() => void) | null = null;

  constructor(scene: Scene) {
    this.scene = scene;
    this.createBadge();
    this.createPanel();
    i18n.on('languageChanged', this.handleLanguageChange);
  }

  private getPanelLayout(): {
    textureWidth: number;
    textureHeight: number;
    cardX: number;
    cardY: number;
    cardW: number;
    cardH: number;
    sectionY: number;
    tableX: number;
    tableY: number;
    tableW: number;
    headerHeight: number;
    rowHeight: number;
    tableH: number;
    paginationTextY: number;
    paginationArrowLeftX: number;
    paginationArrowRightX: number;
    closeCenterX: number;
    closeCenterY: number;
  } {
    const textureWidth = 1024;
    const textureHeight = 1536;
    const cardX = 40;
    const cardY = 40;
    const cardW = textureWidth - 80;
    const cardH = textureHeight - 80;
    const sectionY = cardY + 120;
    const tableX = cardX + 24;
    const tableY = sectionY + 60;
    const tableW = cardW - 48;
    const headerHeight = 70;
    const rowHeight = 90;
    const tableH = headerHeight + rowHeight * this.itemsPerPage;
    const paginationTextY = tableY + tableH + 110;
    const paginationArrowLeftX = textureWidth / 2 - 120;
    const paginationArrowRightX = textureWidth / 2 + 120;
    const closeCenterX = cardX + cardW - 22;
    const closeCenterY = cardY + 46;

    return {
      textureWidth,
      textureHeight,
      cardX,
      cardY,
      cardW,
      cardH,
      sectionY,
      tableX,
      tableY,
      tableW,
      headerHeight,
      rowHeight,
      tableH,
      paginationTextY,
      paginationArrowLeftX,
      paginationArrowRightX,
      closeCenterX,
      closeCenterY,
    };
  }

  private setPanelPickable(isPickable: boolean): void {
    if (this.panelBackgroundMesh) {
      this.panelBackgroundMesh.isPickable = false;
    }
    if (this.panelTextMesh) {
      this.panelTextMesh.isPickable = false;
    }
    if (this.panelHitMesh) {
      this.panelHitMesh.isPickable = isPickable;
    }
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
    const layout = this.getPanelLayout();
    const panelWidth = 0.75;
    const panelHeight = 1.05;
    const borderWidth = 0.02; 

    const toWorldX = (x: number): number => (x / layout.textureWidth - 0.5) * panelWidth;
    const toWorldY = (y: number): number => panelHeight / 2 - (y / layout.textureHeight) * panelHeight;

    this.panelContainer = new Mesh('xrPanelContainer', this.scene);
    
    this.panelContainer.setEnabled(false);

    
    this.panelBackgroundMesh = MeshBuilder.CreatePlane(
      'panelBg',
      {
        width: panelWidth + borderWidth,
        height: panelHeight + borderWidth,
        sideOrientation: Mesh.FRONTSIDE,
      },
      this.scene,
    );

    const bgMat = new StandardMaterial('panelBgMat', this.scene);
    bgMat.diffuseColor.set(0.95, 0.96, 0.98);
    bgMat.emissiveColor.set(0.95, 0.96, 0.98);
    bgMat.disableDepthWrite = true;
    bgMat.disableLighting = true;
    bgMat.backFaceCulling = true;
    this.panelBackgroundMesh.material = bgMat;
    this.panelBackgroundMesh.isPickable = false;
    this.panelBackgroundMesh.position.set(0, 0, 0.002);
    this.panelBackgroundMesh.renderingGroupId = 1;
    this.panelBackgroundMesh.parent = this.panelContainer;

    
    
    this.propertiesTexture = new DynamicTexture(
      'propertiesTexture',
      { width: layout.textureWidth, height: layout.textureHeight },
      this.scene,
      true,
    );
    this.propertiesTexture.hasAlpha = true;

    const textMat = new StandardMaterial('textMat', this.scene);
    textMat.diffuseTexture = this.propertiesTexture;
    textMat.emissiveTexture = this.propertiesTexture;
    textMat.opacityTexture = this.propertiesTexture;
    textMat.useAlphaFromDiffuseTexture = true;
    textMat.disableDepthWrite = true;
    textMat.disableLighting = true;
    textMat.emissiveColor.set(1, 1, 1);
    textMat.diffuseColor.set(1, 1, 1);
    textMat.specularColor.set(0, 0, 0);
    textMat.backFaceCulling = true;

    
    const textMesh = MeshBuilder.CreatePlane(
      'propertiesPanel',
      { width: panelWidth, height: panelHeight, sideOrientation: Mesh.FRONTSIDE },
      this.scene,
    );
    textMesh.material = textMat;
    textMesh.isPickable = false;
    textMesh.position.set(0, 0, -0.001);
    textMesh.renderingGroupId = 2;
    textMesh.parent = this.panelContainer;
    this.panelTextMesh = textMesh;

    const hitMesh = MeshBuilder.CreatePlane(
      'propertiesPanelHit',
      { width: panelWidth, height: panelHeight, sideOrientation: Mesh.DOUBLESIDE },
      this.scene,
    );
    const hitMat = new StandardMaterial('panelHitMat', this.scene);
    hitMat.disableLighting = true;
    hitMat.disableDepthWrite = true;
    hitMat.alpha = 0;
    hitMesh.material = hitMat;
    hitMesh.isPickable = true;
    hitMesh.position.set(0, 0, -0.002);
    hitMesh.renderingGroupId = 2;
    hitMesh.parent = this.panelContainer;
    this.panelHitMesh = hitMesh;

    
    this.closeButtonResult = ButtonFactory.createButton(this.scene, {
      id: 'closeButton',
      position: {
        x: toWorldX(layout.closeCenterX),
        y: toWorldY(layout.closeCenterY),
        z: -0.02,
      },
      onClick: () => {
                this.togglePanel();
      },
    });
    if (this.closeButtonResult) {
      this.closeButtonResult.mesh.scaling.set(1.4, 1.4, 1);
      this.closeButtonResult.material.alpha = 0;
      this.closeButtonResult.material.disableDepthWrite = true;
      this.closeButtonResult.material.backFaceCulling = false;
      this.closeButtonResult.mesh.renderingGroupId = 2;
      this.closeButtonResult.mesh.parent = this.panelContainer;
    }

    
    this.scrollUpButtonResult = ButtonFactory.createButton(this.scene, {
      id: 'scrollUpButton',
      position: {
        x: toWorldX(layout.paginationArrowLeftX),
        y: toWorldY(layout.paginationTextY),
        z: -0.02,
      },
      onClick: () => {
        this.scrollUp();
      },
    });
    if (this.scrollUpButtonResult) {
      this.scrollUpButtonResult.mesh.scaling.set(1.4, 1.4, 1);
      this.scrollUpButtonResult.material.alpha = 0;
      this.scrollUpButtonResult.material.disableDepthWrite = true;
      this.scrollUpButtonResult.material.backFaceCulling = false;
      this.scrollUpButtonResult.mesh.renderingGroupId = 2;
      this.scrollUpButtonResult.mesh.parent = this.panelContainer;
    }

    
    this.scrollDownButtonResult = ButtonFactory.createButton(this.scene, {
      id: 'scrollDownButton',
      position: {
        x: toWorldX(layout.paginationArrowRightX),
        y: toWorldY(layout.paginationTextY),
        z: -0.02,
      },
      onClick: () => {
        this.scrollDown();
      },
    });
    if (this.scrollDownButtonResult) {
      this.scrollDownButtonResult.mesh.scaling.set(1.4, 1.4, 1);
      this.scrollDownButtonResult.material.alpha = 0;
      this.scrollDownButtonResult.material.disableDepthWrite = true;
      this.scrollDownButtonResult.material.backFaceCulling = false;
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

    const layout = this.getPanelLayout();
    const ctx = this.propertiesTexture.getContext() as CanvasRenderingContext2D;
    const textureWidth = layout.textureWidth;
    const textureHeight = layout.textureHeight;

    
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, textureWidth, textureHeight);

    
    const roundRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number,
      fill: string,
      stroke?: string,
    ) => {
      ctx.beginPath();
      if ((ctx as any).roundRect) {
        (ctx as any).roundRect(x, y, w, h, r);
      } else {
        const rr = Math.min(r, w / 2, h / 2);
        ctx.moveTo(x + rr, y);
        ctx.lineTo(x + w - rr, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
        ctx.lineTo(x + w, y + h - rr);
        ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
        ctx.lineTo(x + rr, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
        ctx.lineTo(x, y + rr);
        ctx.quadraticCurveTo(x, y, x + rr, y);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    };

    roundRect(layout.cardX, layout.cardY, layout.cardW, layout.cardH, 28, '#ffffff');

    
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 64px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      i18n.t('domains.plots.sections.details', 'Details'),
      layout.cardX + 28,
      layout.cardY + 18,
    );

    
    ctx.textAlign = 'right';
    ctx.font = '700 56px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('X', layout.closeCenterX, layout.cardY + 18);
    ctx.textAlign = 'left';

    
    ctx.fillStyle = '#111827';
    ctx.font = '600 44px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      i18n.t('domains.maps.mapDetails.title', 'Map elements'),
      layout.cardX + 28,
      layout.sectionY,
    );

    
    ctx.textAlign = 'left';

    
    roundRect(layout.tableX, layout.tableY, layout.tableW, layout.tableH, 18, '#ffffff', '#e5e7eb');

    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(layout.tableX, layout.tableY, layout.tableW, layout.headerHeight);

    ctx.fillStyle = '#0f172a';
    ctx.font = '600 36px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      i18n.t('domains.maps.mapDetails.key', 'Property'),
      layout.tableX + 24,
      layout.tableY + layout.headerHeight / 2,
    );

    ctx.textAlign = 'right';
    ctx.fillText(
      i18n.t('domains.maps.mapDetails.value', 'Value'),
      layout.tableX + layout.tableW - 24,
      layout.tableY + layout.headerHeight / 2,
    );
    ctx.textAlign = 'left';

    
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(layout.tableX, layout.tableY + layout.headerHeight);
    ctx.lineTo(layout.tableX + layout.tableW, layout.tableY + layout.headerHeight);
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

    
    const rowHeight = layout.rowHeight;
    const maxKeyLength = 18;
    const maxValueLength = 22;

    visibleEntries.forEach((entry, index) => {
      const rowY = layout.tableY + layout.headerHeight + index * rowHeight;
      const rowEndY = rowY + rowHeight;

      
      if (index % 2 === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(layout.tableX, rowY, layout.tableW, rowHeight);
      } else {
        ctx.fillStyle = '#f9fafb';
        ctx.fillRect(layout.tableX, rowY, layout.tableW, rowHeight);
      }

      
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(layout.tableX, rowEndY);
      ctx.lineTo(layout.tableX + layout.tableW, rowEndY);
      ctx.stroke();

      
      ctx.fillStyle = '#334155';
      ctx.font = '500 34px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const displayKey =
        entry.key.length > maxKeyLength ? entry.key.substring(0, maxKeyLength) + '...' : entry.key;
      ctx.fillText(displayKey, layout.tableX + 24, rowY + rowHeight / 2);

      
      ctx.fillStyle = '#0f172a';
      ctx.font = '500 34px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      const displayValue =
        entry.value.length > maxValueLength
          ? entry.value.substring(0, maxValueLength) + '...'
          : entry.value;
      ctx.fillText(displayValue, layout.tableX + layout.tableW - 24, rowY + rowHeight / 2);
    });

    
    const totalCount = entries.length;
    const startIdx = totalCount === 0 ? 0 : this.scrollIndex * this.itemsPerPage + 1;
    const endIdx =
      totalCount === 0 ? 0 : Math.min((this.scrollIndex + 1) * this.itemsPerPage, totalCount);
    ctx.fillStyle = '#6b7280';
    ctx.font = '600 36px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const ofLabel = i18n.t('common.of', 'of');
    ctx.fillText(
      `${startIdx}-${endIdx} ${ofLabel} ${totalCount}`,
      textureWidth / 2,
      layout.paginationTextY,
    );

    
    const hasPrev = this.scrollIndex > 0;
    const hasNext = this.scrollIndex < Math.ceil(totalCount / this.itemsPerPage) - 1;

    if (this.scrollUpButtonResult) {
      this.scrollUpButtonResult.mesh.isPickable = hasPrev;
    }
    if (this.scrollDownButtonResult) {
      this.scrollDownButtonResult.mesh.isPickable = hasNext;
    }

    if (totalCount > this.itemsPerPage) {
      ctx.font = '700 38px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = hasPrev ? '#111827' : '#cbd5f5';
      ctx.fillText('<', layout.paginationArrowLeftX, layout.paginationTextY);
      ctx.fillStyle = hasNext ? '#111827' : '#cbd5f5';
      ctx.fillText('>', layout.paginationArrowRightX, layout.paginationTextY);
    }

    this.propertiesTexture.update();
  }

  
  private renderEmptyPanel(): void {
    if (!this.propertiesTexture) return;

    const layout = this.getPanelLayout();
    const ctx = this.propertiesTexture.getContext() as CanvasRenderingContext2D;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, layout.textureWidth, layout.textureHeight);

    ctx.fillStyle = '#6b7280';
    ctx.font = '600 40px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      i18n.t('common.noRows', 'No details available'),
      layout.textureWidth / 2,
      layout.textureHeight / 2,
    );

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
    this.setPanelPickable(this.panelExpanded);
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
    this.setPanelPickable(visible);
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

    
    const panelOffset = new Vector3(0, -0.12, 0);
    const lateralOffset = right.scale(-0.55);
    const depthOffset = forward.scale(2.0);
    const panelPos = cameraPos.clone().add(depthOffset).add(lateralOffset).add(panelOffset);

    
    const currentPos = this.panelContainer.position.clone();
    const smoothPos = Vector3.Lerp(currentPos, panelPos, this.smoothingFactor);
    this.panelContainer.position.copyFrom(smoothPos);

    
    
    const toCamera = cameraPos.subtract(this.panelContainer.position);
    toCamera.y = 0;
    if (toCamera.lengthSquared() < 1e-4) {
      toCamera.copyFrom(forward).scaleInPlace(-1);
    }
    toCamera.normalize();
    const targetRotation = this.scene.useRightHandedSystem
      ? Quaternion.FromLookDirectionRH(toCamera, Vector3.Up())
      : Quaternion.FromLookDirectionLH(toCamera, Vector3.Up());

    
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
    i18n.off('languageChanged', this.handleLanguageChange);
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
