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

/**
 * XRUIPanel - Displays building properties in VR
 * Similar to DetailsPanel in 2D/3D but adapted for 3D VR interaction
 */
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

  // Smooth movement
  private targetPosition: Vector3 | null = null;
  private targetRotation: Quaternion | null = null;
  private smoothingFactor = 0.15; // 0-1, higher = faster. 0.15 = smooth but responsive

  // Badge button callback
  public onButton1Pressed: (() => void) | null = null;

  constructor(scene: Scene) {
    this.scene = scene;
    this.createBadge();
    this.createPanel();
  }

  /**
   * Create badge on wrist - single button to toggle panel
   */
  private createBadge(): void {
    this.badgeContainer = new Mesh('badgeContainer', this.scene);
    this.badgeContainer.billboardMode = Mesh.BILLBOARDMODE_NONE;
    this.badgeContainer.rotation.x = -Math.PI / 2;

    this.badgeButton = ButtonFactory.createButton(this.scene, {
      id: 'badgeButton',
      position: { x: 0, y: 0, z: 0 },
      onClick: () => {
        console.log('[XRUIPanel] Badge button clicked');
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

  /**
   * Create main panel - large 3D plane with scrollable properties
   */
  private createPanel(): void {
    const panelWidth = 0.9;
    const panelHeight = 1.0;
    const buttonSize = 0.08;
    const borderWidth = 0.02; // Border thickness - make background slightly larger

    this.panelContainer = new Mesh('xrPanelContainer', this.scene);
    // Don't use billboardMode - we'll rotate it manually for better control
    this.panelContainer.setEnabled(false);

    // Background plane with border (dark frame) - slightly larger to show border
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
    this.panelBackgroundMesh.position.set(0, 0, 0); // Explicitly centered
    this.panelBackgroundMesh.renderingGroupId = 1;
    this.panelBackgroundMesh.parent = this.panelContainer;

    // Properties texture plane (where text is rendered)
    // Make it the EXACT same size as ORIGINAL panel width/height
    const textureWidth = 1024;
    const textureHeight = 1536;
    this.propertiesTexture = new DynamicTexture('propertiesTexture', textureWidth);

    const textMat = new StandardMaterial('textMat', this.scene);
    textMat.emissiveTexture = this.propertiesTexture;
    textMat.disableDepthWrite = true;

    // Use original panel dimensions (smaller than background to show border)
    const textMesh = MeshBuilder.CreatePlane(
      'propertiesPanel',
      { width: panelWidth, height: panelHeight },
      this.scene,
    );
    textMesh.material = textMat;
    textMesh.isPickable = false;
    textMesh.position.set(0, 0, 0); // Explicitly centered with Z offset
    textMesh.renderingGroupId = 2;
    textMesh.parent = this.panelContainer;

    // Close button (top-right)
    this.closeButtonResult = ButtonFactory.createButton(this.scene, {
      id: 'closeButton',
      position: {
        x: panelWidth / 2 - buttonSize / 2 - 0.015,
        y: panelHeight / 2 - buttonSize / 2 - 0.015,
        z: 0.02,
      },
      onClick: () => {
        console.log('[XRUIPanel] Close button clicked');
        this.togglePanel();
      },
    });
    if (this.closeButtonResult) {
      this.closeButtonResult.mesh.scaling.set(0.5, 0.5, 1);
      this.closeButtonResult.mesh.renderingGroupId = 2;
      this.closeButtonResult.mesh.parent = this.panelContainer;
    }

    // Scroll up button (bottom-left area)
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

    // Scroll down button (bottom-right area)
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

  /**
   * Set building properties to display - similar to DetailsPanel.properties
   */
  public setFeatureProperties(properties: GeoJSON.GeoJsonProperties | null): void {
    this.currentProperties = properties;
    this.scrollIndex = 0;

    if (!properties) {
      this.renderEmptyPanel();
      return;
    }

    this.renderPropertiesPanel();
  }

  /**
   * Render properties as formatted text on the texture - table format like DetailsPanel
   */
  private renderPropertiesPanel(): void {
    if (!this.propertiesTexture || !this.currentProperties) return;

    const ctx = this.propertiesTexture.getContext();
    const textureWidth = 1024;
    const textureHeight = 1536;

    // High-quality smoothing
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Clear background with gradient effect
    const gradient = ctx.createLinearGradient(0, 0, 0, textureHeight);
    gradient.addColorStop(0, '#fafafa');
    gradient.addColorStop(1, '#f0f0f0');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, textureWidth, textureHeight);

    // Top accent bar
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(0, 0, textureWidth, 8);

    // Title "Details"
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 90px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Details', 50, 30);

    // Divider
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(50, 130);
    ctx.lineTo(textureWidth - 50, 130);
    ctx.stroke();

    // Section label "Map elements"
    ctx.fillStyle = '#6b7280';
    ctx.font = '60px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Map elements', 55, 160);

    // Table headers section with background
    ctx.fillStyle = '#f9fafb';
    ctx.fillRect(40, 240, textureWidth - 80, 90);

    // Table headers with better styling
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 62px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Property', 60, 260);

    ctx.textAlign = 'right';
    ctx.fillText('Value', textureWidth - 60, 260);
    ctx.textAlign = 'left';

    // Header underline
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(50, 340);
    ctx.lineTo(textureWidth - 50, 340);
    ctx.stroke();

    // Convert properties to entries and apply pagination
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

    // Render table rows with consistent styling
    let yOffset = 380;
    const rowHeight = 105;
    const maxKeyLength = 18;
    const maxValueLength = 22;
    const rowPaddingY = 15;

    visibleEntries.forEach((entry, index) => {
      const rowY = yOffset - 30;
      const rowEndY = rowY + rowHeight;

      // Alternating background - slightly more prominent
      if (index % 2 === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(40, rowY, textureWidth - 80, rowHeight);
      } else {
        ctx.fillStyle = '#f9fafb';
        ctx.fillRect(40, rowY, textureWidth - 80, rowHeight);
      }

      // Divider line between rows
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(50, rowEndY);
      ctx.lineTo(textureWidth - 50, rowEndY);
      ctx.stroke();

      // Key column - bold dark gray
      ctx.fillStyle = '#374151';
      ctx.font = 'bold 58px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const displayKey =
        entry.key.length > maxKeyLength ? entry.key.substring(0, maxKeyLength) + '...' : entry.key;
      ctx.fillText(displayKey, 60, rowY + rowHeight / 2);

      // Value column - regular dark (right aligned)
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

    // Final border line
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(50, yOffset - 30);
    ctx.lineTo(textureWidth - 50, yOffset - 30);
    ctx.stroke();

    // Pagination section
    const paginationY = yOffset + 30;

    // Pagination background
    ctx.fillStyle = '#f9fafb';
    ctx.fillRect(40, paginationY - 20, textureWidth - 80, 120);

    // Pagination indicator text
    const totalCount = entries.length;
    const startIdx = this.scrollIndex * this.itemsPerPage + 1;
    const endIdx = Math.min((this.scrollIndex + 1) * this.itemsPerPage, totalCount);
    ctx.fillStyle = '#6b7280';
    ctx.font = '54px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${startIdx}-${endIdx} of ${totalCount}`, textureWidth / 2, paginationY + 30);

    // Navigation hint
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

  /**
   * Render empty panel when no properties
   */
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

  /**
   * Scroll up (previous page)
   */
  private scrollUp(): void {
    if (this.scrollIndex > 0) {
      this.scrollIndex--;
      this.renderPropertiesPanel();
    }
  }

  /**
   * Scroll down (next page)
   */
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

  /**
   * Toggle panel visibility
   */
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

  /**
   * Set panel visibility
   */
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

  /**
   * Position badge on wrist
   */
  public setBadgeAnchorPosition(position: Vector3): void {
    if (this.badgeContainer) {
      this.badgeContainer.position.copyFrom(position);
    }
  }

  /**
   * Get badge mesh for reference
   */
  public getBadgeMesh(): Mesh | null {
    return this.badgeContainer;
  }

  /**
   * Update panel position and rotation to face camera with smooth movement
   */
  public updateFromCamera(cameraPos: Vector3, cameraForward: Vector3): void {
    if (!this.panelContainer) return;

    const forward = cameraForward.clone();
    forward.y = 0;
    if (forward.lengthSquared() < 1e-4) {
      forward.set(0, 0, 1);
    }
    forward.normalize();

    // Right vector (left-handed Babylon)
    const right = Vector3.Cross(Vector3.Up(), forward).normalize();

    // Position panel: left side of view, close and slightly lower
    const panelOffset = new Vector3(0, -0.15, 0);
    const lateralOffset = right.scale(-0.8);
    const depthOffset = forward.scale(1.3);
    const panelPos = cameraPos.clone().add(depthOffset).add(lateralOffset).add(panelOffset);

    // Smooth position interpolation (lerp)
    const currentPos = this.panelContainer.position.clone();
    const smoothPos = Vector3.Lerp(currentPos, panelPos, this.smoothingFactor);
    this.panelContainer.position.copyFrom(smoothPos);

    // Panel rotation: only Y axis (yaw) - keep X and Z fixed
    // Calculate only the horizontal yaw angle from camera forward
    const yawAngle = Math.atan2(forward.x, forward.z);
    const targetRotation = Quaternion.RotationAxis(Vector3.Up(), yawAngle);

    // Smooth rotation interpolation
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

  /**
   * Clean up resources
   */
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
