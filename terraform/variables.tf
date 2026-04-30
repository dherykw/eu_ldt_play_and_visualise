# ============================================================
# Azure Credentials
# ============================================================
variable "subscription_id" {
  description = "Azure Subscription ID"
  type        = string
}

variable "client_id" {
  description = "Service Principal Client ID"
  type        = string
}

variable "client_secret" {
  description = "Service Principal Client Secret"
  type        = string
  sensitive   = true
}

variable "tenant_id" {
  description = "Azure Tenant ID"
  type        = string
}

# ============================================================
# Infrastructure
# ============================================================
variable "resource_group_name" {
  description = "Name of the Resource Group to create"
  type        = string
}

variable "location" {
  description = "Azure region for all resources (e.g. westeurope)"
  type        = string
  default     = "westeurope"
}

variable "environment_name" {
  description = "Environment name used for resource naming (e.g. barcelona, madrid)"
  type        = string
}

variable "acr_name" {
  description = "Azure Container Registry name (globally unique, 5-50 alphanumeric lowercase)"
  type        = string
}

# ============================================================
# AKS
# ============================================================
variable "aks_cluster_name" {
  description = "AKS cluster name suffix"
  type        = string
  default     = "playvisualise"
}

variable "aks_node_count" {
  description = "Initial number of AKS nodes"
  type        = number
  default     = 2
}

variable "aks_min_node_count" {
  description = "Minimum number of AKS nodes for autoscaling"
  type        = number
  default     = 1
}

variable "aks_max_node_count" {
  description = "Maximum number of AKS nodes for autoscaling"
  type        = number
  default     = 3
}

variable "aks_kubernetes_version" {
  description = "Kubernetes version for the AKS cluster"
  type        = string
  default     = "1.34.4"
}

variable "aks_vm_size" {
  description = "VM size for AKS nodes"
  type        = string
  default     = "Standard_D4s_v3"
}

# ============================================================
# Networking
# ============================================================
variable "vnet_name" {
  description = "Virtual Network name suffix"
  type        = string
  default     = "vnet"
}

variable "tool_subnet_address_prefixes" {
  description = "IP address range for the tool subnet (e.g. 10.0.5.0/24)"
  type        = string
  default     = "10.0.5.0/24"
}

variable "vnet_address_space" {
  description = "Address space for the Virtual Network"
  type        = string
  default     = "10.0.0.0/8"
}

locals {
  tags = {
    environment = var.environment_name
    project     = "EU LDT TOOLBOX"
    tool        = "Play and Visualise"
  }
}
