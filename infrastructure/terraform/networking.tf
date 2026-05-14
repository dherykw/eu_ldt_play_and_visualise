data "azurerm_virtual_network" "shared" {
  name                = "eu-ldt-${var.vnet_name}"
  resource_group_name = var.resource_group_name
}

resource "azurerm_subnet" "tool_subnet" {
  name                 = "eu-ldt-subnet-tool1-${var.environment_name}"
  resource_group_name  = var.resource_group_name
  virtual_network_name = data.azurerm_virtual_network.shared.name
  address_prefixes     = [var.tool_subnet_address_prefixes]
}
