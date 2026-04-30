# ============================================================
# Resource Group
# ============================================================
resource "azurerm_resource_group" "main" {
  name     = var.resource_group_name
  location = var.location
  tags     = local.tags
}

# ============================================================
# Azure Container Registry
# ============================================================
resource "azurerm_container_registry" "acr" {
  name                = var.acr_name
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  sku                 = "Standard"
  admin_enabled       = true
  tags                = local.tags
}

# ============================================================
# AKS Cluster
# ============================================================
resource "azurerm_kubernetes_cluster" "aks" {
  name                = "eu-ldt-tool-01-${var.aks_cluster_name}-${var.environment_name}"
  kubernetes_version  = var.aks_kubernetes_version
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
  dns_prefix          = "eu-ldt-tool-01-${var.aks_cluster_name}-${var.environment_name}"

  default_node_pool {
    name                        = "system"
    node_count                  = var.aks_node_count
    vm_size                     = var.aks_vm_size
    type                        = "VirtualMachineScaleSets"
    auto_scaling_enabled        = true
    min_count                   = var.aks_min_node_count
    max_count                   = var.aks_max_node_count
    vnet_subnet_id              = azurerm_subnet.tool_subnet.id
    temporary_name_for_rotation = "temptox64"
  }


  identity {
    type = "SystemAssigned"
  }

  network_profile {
    network_plugin    = "azure"
    load_balancer_sku = "standard"
    service_cidr      = "172.16.0.0/16"
    dns_service_ip    = "172.16.0.10"
  }

  tags = merge(local.tags, {
    scope = "Tool 01"
    name  = "EU LDT Play and Visualise"
  })
}
