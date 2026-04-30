resource "azurerm_virtual_network" "main" {
  name                = "eu-ldt-${var.vnet_name}-${var.environment_name}"
  address_space       = [var.vnet_address_space]
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
  tags                = local.tags
}

resource "azurerm_subnet" "tool_subnet" {
  name                 = "eu-ldt-subnet-tool1-${var.environment_name}"
  resource_group_name  = azurerm_resource_group.main.name
  virtual_network_name = azurerm_virtual_network.main.name
  address_prefixes     = [var.tool_subnet_address_prefixes]
}
