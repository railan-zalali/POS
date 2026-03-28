export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          created_at: string | null
          id: string
          ip_address: unknown
          new_values: Json | null
          old_values: Json | null
          record_id: string | null
          table_name: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string | null
          id?: string
          ip_address?: unknown
          new_values?: Json | null
          old_values?: Json | null
          record_id?: string | null
          table_name?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          id?: string
          ip_address?: unknown
          new_values?: Json | null
          old_values?: Json | null
          record_id?: string | null
          table_name?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          code: string
          color: string | null
          created_at: string | null
          description: string | null
          icon: string | null
          id: string
          is_active: boolean | null
          name: string
          stock_method: Database["public"]["Enums"]["stock_method_enum"] | null
          updated_at: string | null
        }
        Insert: {
          code: string
          color?: string | null
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          stock_method?: Database["public"]["Enums"]["stock_method_enum"] | null
          updated_at?: string | null
        }
        Update: {
          code?: string
          color?: string | null
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          stock_method?: Database["public"]["Enums"]["stock_method_enum"] | null
          updated_at?: string | null
        }
        Relationships: []
      }
      customers: {
        Row: {
          address: string | null
          code: string | null
          created_at: string | null
          credit_limit: number | null
          district: string | null
          email: string | null
          id: string
          is_active: boolean | null
          name: string
          nik: string | null
          notes: string | null
          outstanding_balance: number | null
          phone: string | null
          regency: string | null
          updated_at: string | null
          village: string | null
        }
        Insert: {
          address?: string | null
          code?: string | null
          created_at?: string | null
          credit_limit?: number | null
          district?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          nik?: string | null
          notes?: string | null
          outstanding_balance?: number | null
          phone?: string | null
          regency?: string | null
          updated_at?: string | null
          village?: string | null
        }
        Update: {
          address?: string | null
          code?: string | null
          created_at?: string | null
          credit_limit?: number | null
          district?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          nik?: string | null
          notes?: string | null
          outstanding_balance?: number | null
          phone?: string | null
          regency?: string | null
          updated_at?: string | null
          village?: string | null
        }
        Relationships: []
      }
      goods_receipt_notes: {
        Row: {
          created_at: string | null
          grn_number: string
          id: string
          notes: string | null
          po_id: string | null
          po_number: string | null
          proof_urls: string[] | null
          received_by: string | null
          received_date: string
          status: Database["public"]["Enums"]["grn_status_enum"] | null
          supplier_id: string | null
          supplier_name: string | null
          total_amount: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          grn_number: string
          id?: string
          notes?: string | null
          po_id?: string | null
          po_number?: string | null
          proof_urls?: string[] | null
          received_by?: string | null
          received_date?: string
          status?: Database["public"]["Enums"]["grn_status_enum"] | null
          supplier_id?: string | null
          supplier_name?: string | null
          total_amount?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          grn_number?: string
          id?: string
          notes?: string | null
          po_id?: string | null
          po_number?: string | null
          proof_urls?: string[] | null
          received_by?: string | null
          received_date?: string
          status?: Database["public"]["Enums"]["grn_status_enum"] | null
          supplier_id?: string | null
          supplier_name?: string | null
          total_amount?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "goods_receipt_notes_po_id_fkey"
            columns: ["po_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goods_receipt_notes_received_by_fkey"
            columns: ["received_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goods_receipt_notes_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      grn_items: {
        Row: {
          batch_number: string | null
          expire_date: string | null
          grn_id: string
          id: string
          notes: string | null
          po_item_id: string | null
          product_id: string
          product_name: string | null
          quantity_ordered: number | null
          quantity_received: number
          subtotal: number
          unit_id: string | null
          unit_name: string | null
          unit_price: number
        }
        Insert: {
          batch_number?: string | null
          expire_date?: string | null
          grn_id: string
          id?: string
          notes?: string | null
          po_item_id?: string | null
          product_id: string
          product_name?: string | null
          quantity_ordered?: number | null
          quantity_received: number
          subtotal: number
          unit_id?: string | null
          unit_name?: string | null
          unit_price: number
        }
        Update: {
          batch_number?: string | null
          expire_date?: string | null
          grn_id?: string
          id?: string
          notes?: string | null
          po_item_id?: string | null
          product_id?: string
          product_name?: string | null
          quantity_ordered?: number | null
          quantity_received?: number
          subtotal?: number
          unit_id?: string | null
          unit_name?: string | null
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "grn_items_grn_id_fkey"
            columns: ["grn_id"]
            isOneToOne: false
            referencedRelation: "goods_receipt_notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grn_items_po_item_id_fkey"
            columns: ["po_item_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grn_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grn_items_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_sequences: {
        Row: {
          date_key: string
          id: string
          last_sequence: number | null
          prefix: string
        }
        Insert: {
          date_key: string
          id?: string
          last_sequence?: number | null
          prefix: string
        }
        Update: {
          date_key?: string
          id?: string
          last_sequence?: number | null
          prefix?: string
        }
        Relationships: []
      }
      permissions: {
        Row: {
          action: string
          description: string | null
          id: string
          module: string
        }
        Insert: {
          action: string
          description?: string | null
          id?: string
          module: string
        }
        Update: {
          action?: string
          description?: string | null
          id?: string
          module?: string
        }
        Relationships: []
      }
      product_batches: {
        Row: {
          batch_number: string
          created_at: string | null
          expire_date: string | null
          grn_id: string | null
          id: string
          initial_qty: number
          notes: string | null
          product_id: string
          purchase_price: number
          received_date: string
          remaining_qty: number
          status: Database["public"]["Enums"]["batch_status_enum"] | null
          unit_id: string | null
          updated_at: string | null
        }
        Insert: {
          batch_number: string
          created_at?: string | null
          expire_date?: string | null
          grn_id?: string | null
          id?: string
          initial_qty?: number
          notes?: string | null
          product_id: string
          purchase_price?: number
          received_date?: string
          remaining_qty?: number
          status?: Database["public"]["Enums"]["batch_status_enum"] | null
          unit_id?: string | null
          updated_at?: string | null
        }
        Update: {
          batch_number?: string
          created_at?: string | null
          expire_date?: string | null
          grn_id?: string | null
          id?: string
          initial_qty?: number
          notes?: string | null
          product_id?: string
          purchase_price?: number
          received_date?: string
          remaining_qty?: number
          status?: Database["public"]["Enums"]["batch_status_enum"] | null
          unit_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_batch_grn"
            columns: ["grn_id"]
            isOneToOne: false
            referencedRelation: "goods_receipt_notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_batches_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_batches_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      product_suppliers: {
        Row: {
          id: string
          is_primary: boolean | null
          product_id: string
          purchase_price: number | null
          supplier_id: string
          supplier_product_code: string | null
        }
        Insert: {
          id?: string
          is_primary?: boolean | null
          product_id: string
          purchase_price?: number | null
          supplier_id: string
          supplier_product_code?: string | null
        }
        Update: {
          id?: string
          is_primary?: boolean | null
          product_id?: string
          purchase_price?: number | null
          supplier_id?: string
          supplier_product_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_suppliers_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_suppliers_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      product_units: {
        Row: {
          conversion_factor: number
          created_at: string | null
          id: string
          is_base_unit: boolean | null
          is_purchase_unit: boolean | null
          is_selling_unit: boolean | null
          product_id: string
          purchase_price: number | null
          selling_price: number | null
          unit_id: string
        }
        Insert: {
          conversion_factor?: number
          created_at?: string | null
          id?: string
          is_base_unit?: boolean | null
          is_purchase_unit?: boolean | null
          is_selling_unit?: boolean | null
          product_id: string
          purchase_price?: number | null
          selling_price?: number | null
          unit_id: string
        }
        Update: {
          conversion_factor?: number
          created_at?: string | null
          id?: string
          is_base_unit?: boolean | null
          is_purchase_unit?: boolean | null
          is_selling_unit?: boolean | null
          product_id?: string
          purchase_price?: number | null
          selling_price?: number | null
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_units_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_units_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          barcode: string | null
          base_unit_id: string | null
          category_id: string | null
          code: string
          created_at: string | null
          created_by: string | null
          current_stock: number | null
          description: string | null
          id: string
          image_urls: string[] | null
          is_active: boolean | null
          min_stock: number | null
          name: string
          notes: string | null
          purchase_price: number | null
          selling_price: number | null
          updated_at: string | null
        }
        Insert: {
          barcode?: string | null
          base_unit_id?: string | null
          category_id?: string | null
          code: string
          created_at?: string | null
          created_by?: string | null
          current_stock?: number | null
          description?: string | null
          id?: string
          image_urls?: string[] | null
          is_active?: boolean | null
          min_stock?: number | null
          name: string
          notes?: string | null
          purchase_price?: number | null
          selling_price?: number | null
          updated_at?: string | null
        }
        Update: {
          barcode?: string | null
          base_unit_id?: string | null
          category_id?: string | null
          code?: string
          created_at?: string | null
          created_by?: string | null
          current_stock?: number | null
          description?: string | null
          id?: string
          image_urls?: string[] | null
          is_active?: boolean | null
          min_stock?: number | null
          name?: string
          notes?: string | null
          purchase_price?: number | null
          selling_price?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_base_unit_id_fkey"
            columns: ["base_unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_order_items: {
        Row: {
          id: string
          notes: string | null
          po_id: string
          product_code: string | null
          product_id: string
          product_name: string | null
          quantity_ordered: number
          quantity_received: number | null
          subtotal: number
          unit_id: string | null
          unit_name: string | null
          unit_price: number
        }
        Insert: {
          id?: string
          notes?: string | null
          po_id: string
          product_code?: string | null
          product_id: string
          product_name?: string | null
          quantity_ordered: number
          quantity_received?: number | null
          subtotal: number
          unit_id?: string | null
          unit_name?: string | null
          unit_price: number
        }
        Update: {
          id?: string
          notes?: string | null
          po_id?: string
          product_code?: string | null
          product_id?: string
          product_name?: string | null
          quantity_ordered?: number
          quantity_received?: number | null
          subtotal?: number
          unit_id?: string | null
          unit_name?: string | null
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "purchase_order_items_po_id_fkey"
            columns: ["po_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_items_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_orders: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string | null
          created_by: string | null
          expected_delivery_date: string | null
          id: string
          notes: string | null
          order_date: string
          po_number: string
          status: Database["public"]["Enums"]["po_status_enum"] | null
          subtotal: number | null
          supplier_id: string
          supplier_name: string | null
          tax_amount: number | null
          total_amount: number | null
          updated_at: string | null
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          created_by?: string | null
          expected_delivery_date?: string | null
          id?: string
          notes?: string | null
          order_date?: string
          po_number: string
          status?: Database["public"]["Enums"]["po_status_enum"] | null
          subtotal?: number | null
          supplier_id: string
          supplier_name?: string | null
          tax_amount?: number | null
          total_amount?: number | null
          updated_at?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          created_by?: string | null
          expected_delivery_date?: string | null
          id?: string
          notes?: string | null
          order_date?: string
          po_number?: string
          status?: Database["public"]["Enums"]["po_status_enum"] | null
          subtotal?: number | null
          supplier_id?: string
          supplier_name?: string | null
          tax_amount?: number | null
          total_amount?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_orders_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          id: string
          permission_id: string
          role_id: string
        }
        Insert: {
          id?: string
          permission_id: string
          role_id: string
        }
        Update: {
          id?: string
          permission_id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          created_at: string | null
          description: string | null
          display_name: string
          id: string
          is_system: boolean | null
          name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          display_name: string
          id?: string
          is_system?: boolean | null
          name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          display_name?: string
          id?: string
          is_system?: boolean | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      sale_drafts: {
        Row: {
          created_at: string | null
          created_by: string | null
          customer_id: string | null
          discount_total: number | null
          draft_name: string | null
          id: string
          items: Json
          notes: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          customer_id?: string | null
          discount_total?: number | null
          draft_name?: string | null
          id?: string
          items?: Json
          notes?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          customer_id?: string | null
          discount_total?: number | null
          draft_name?: string | null
          id?: string
          items?: Json
          notes?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sale_drafts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_drafts_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      sale_payment_details: {
        Row: {
          amount: number
          id: string
          payment_method: Database["public"]["Enums"]["payment_method_enum"]
          proof_url: string | null
          reference: string | null
          transaction_id: string
        }
        Insert: {
          amount: number
          id?: string
          payment_method: Database["public"]["Enums"]["payment_method_enum"]
          proof_url?: string | null
          reference?: string | null
          transaction_id: string
        }
        Update: {
          amount?: number
          id?: string
          payment_method?: Database["public"]["Enums"]["payment_method_enum"]
          proof_url?: string | null
          reference?: string | null
          transaction_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sale_payment_details_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "sales_transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_item_batches: {
        Row: {
          batch_id: string
          id: string
          quantity_taken: number
          sale_item_id: string
        }
        Insert: {
          batch_id: string
          id?: string
          quantity_taken: number
          sale_item_id: string
        }
        Update: {
          batch_id?: string
          id?: string
          quantity_taken?: number
          sale_item_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_item_batches_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "product_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_item_batches_sale_item_id_fkey"
            columns: ["sale_item_id"]
            isOneToOne: false
            referencedRelation: "sales_transaction_items"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_transaction_items: {
        Row: {
          created_at: string | null
          discount_amount: number | null
          discount_percent: number | null
          id: string
          product_code: string | null
          product_id: string
          product_name: string | null
          purchase_price: number | null
          quantity: number
          subtotal: number
          transaction_id: string
          unit_id: string | null
          unit_name: string | null
          unit_price: number
        }
        Insert: {
          created_at?: string | null
          discount_amount?: number | null
          discount_percent?: number | null
          id?: string
          product_code?: string | null
          product_id: string
          product_name?: string | null
          purchase_price?: number | null
          quantity: number
          subtotal: number
          transaction_id: string
          unit_id?: string | null
          unit_name?: string | null
          unit_price: number
        }
        Update: {
          created_at?: string | null
          discount_amount?: number | null
          discount_percent?: number | null
          id?: string
          product_code?: string | null
          product_id?: string
          product_name?: string | null
          purchase_price?: number | null
          quantity?: number
          subtotal?: number
          transaction_id?: string
          unit_id?: string | null
          unit_name?: string | null
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "sales_transaction_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_transaction_items_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "sales_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_transaction_items_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_transactions: {
        Row: {
          amount_paid: number | null
          cashier_id: string
          change_amount: number | null
          created_at: string | null
          credit_amount: number | null
          customer_id: string | null
          customer_name: string | null
          discount_amount: number | null
          dp_amount: number | null
          id: string
          invoice_number: string
          notes: string | null
          payment_method: Database["public"]["Enums"]["payment_method_enum"]
          payment_proof_url: string | null
          payment_reference: string | null
          status: Database["public"]["Enums"]["transaction_status_enum"] | null
          subtotal: number
          tax_amount: number | null
          total_amount: number
          transaction_date: string
          updated_at: string | null
        }
        Insert: {
          amount_paid?: number | null
          cashier_id: string
          change_amount?: number | null
          created_at?: string | null
          credit_amount?: number | null
          customer_id?: string | null
          customer_name?: string | null
          discount_amount?: number | null
          dp_amount?: number | null
          id?: string
          invoice_number: string
          notes?: string | null
          payment_method: Database["public"]["Enums"]["payment_method_enum"]
          payment_proof_url?: string | null
          payment_reference?: string | null
          status?: Database["public"]["Enums"]["transaction_status_enum"] | null
          subtotal?: number
          tax_amount?: number | null
          total_amount?: number
          transaction_date?: string
          updated_at?: string | null
        }
        Update: {
          amount_paid?: number | null
          cashier_id?: string
          change_amount?: number | null
          created_at?: string | null
          credit_amount?: number | null
          customer_id?: string | null
          customer_name?: string | null
          discount_amount?: number | null
          dp_amount?: number | null
          id?: string
          invoice_number?: string
          notes?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method_enum"]
          payment_proof_url?: string | null
          payment_reference?: string | null
          status?: Database["public"]["Enums"]["transaction_status_enum"] | null
          subtotal?: number
          tax_amount?: number | null
          total_amount?: number
          transaction_date?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sales_transactions_cashier_id_fkey"
            columns: ["cashier_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_transactions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      settings: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          key: string
          updated_at: string | null
          value: Json
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          key: string
          updated_at?: string | null
          value: Json
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          key?: string
          updated_at?: string | null
          value?: Json
        }
        Relationships: []
      }
      stock_movements: {
        Row: {
          batch_id: string | null
          created_at: string | null
          created_by: string | null
          id: string
          movement_type: Database["public"]["Enums"]["stock_movement_type_enum"]
          notes: string | null
          product_id: string
          product_name: string | null
          quantity: number
          reference_id: string | null
          reference_number: string | null
          reference_type: string | null
          stock_after: number | null
          stock_before: number | null
          unit_id: string | null
        }
        Insert: {
          batch_id?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          movement_type: Database["public"]["Enums"]["stock_movement_type_enum"]
          notes?: string | null
          product_id: string
          product_name?: string | null
          quantity: number
          reference_id?: string | null
          reference_number?: string | null
          reference_type?: string | null
          stock_after?: number | null
          stock_before?: number | null
          unit_id?: string | null
        }
        Update: {
          batch_id?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          movement_type?: Database["public"]["Enums"]["stock_movement_type_enum"]
          notes?: string | null
          product_id?: string
          product_name?: string | null
          quantity?: number
          reference_id?: string | null
          reference_number?: string | null
          reference_type?: string | null
          stock_after?: number | null
          stock_before?: number | null
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "product_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_opname_items: {
        Row: {
          actual_stock: number | null
          difference: number | null
          id: string
          notes: string | null
          opname_id: string
          product_id: string
          system_stock: number | null
          unit_id: string | null
        }
        Insert: {
          actual_stock?: number | null
          difference?: number | null
          id?: string
          notes?: string | null
          opname_id: string
          product_id: string
          system_stock?: number | null
          unit_id?: string | null
        }
        Update: {
          actual_stock?: number | null
          difference?: number | null
          id?: string
          notes?: string | null
          opname_id?: string
          product_id?: string
          system_stock?: number | null
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_opname_items_opname_id_fkey"
            columns: ["opname_id"]
            isOneToOne: false
            referencedRelation: "stock_opnames"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_opname_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_opname_items_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_opnames: {
        Row: {
          approved_by: string | null
          created_at: string | null
          created_by: string | null
          id: string
          notes: string | null
          opname_date: string
          opname_number: string
          status: string | null
          updated_at: string | null
        }
        Insert: {
          approved_by?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          notes?: string | null
          opname_date?: string
          opname_number: string
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          approved_by?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          notes?: string | null
          opname_date?: string
          opname_number?: string
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_opnames_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_opnames_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string | null
          bank_account: string | null
          bank_account_name: string | null
          bank_name: string | null
          code: string
          created_at: string | null
          email: string | null
          id: string
          is_active: boolean | null
          name: string
          notes: string | null
          phone: string | null
          pic_name: string | null
          updated_at: string | null
        }
        Insert: {
          address?: string | null
          bank_account?: string | null
          bank_account_name?: string | null
          bank_name?: string | null
          code: string
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          notes?: string | null
          phone?: string | null
          pic_name?: string | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          bank_account?: string | null
          bank_account_name?: string | null
          bank_name?: string | null
          code?: string
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          notes?: string | null
          phone?: string | null
          pic_name?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      units: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          symbol: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          symbol: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          symbol?: string
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          employee_id: string | null
          full_name: string
          id: string
          phone: string | null
          status: Database["public"]["Enums"]["user_status_enum"] | null
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          employee_id?: string | null
          full_name: string
          id: string
          phone?: string | null
          status?: Database["public"]["Enums"]["user_status_enum"] | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          employee_id?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          status?: Database["public"]["Enums"]["user_status_enum"] | null
          updated_at?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role_id: string
          user_id: string
        }
        Insert: {
          id?: string
          role_id: string
          user_id: string
        }
        Update: {
          id?: string
          role_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_stock_opname_atomic: {
        Args: {
          p_created_by: string
          p_items: Json
          p_notes?: string | null
          p_opname_date?: string
        }
        Returns: {
          id: string
          opname_number: string
        }[]
      }
      create_grn_atomic: {
        Args: {
          p_items: Json
          p_notes?: string | null
          p_po_id?: string | null
          p_po_number?: string | null
          p_proof_urls?: string[] | null
          p_received_by: string
          p_received_date?: string
          p_supplier_id: string
          p_supplier_name?: string | null
          p_total_amount?: number
        }
        Returns: {
          id: string
          grn_number: string
        }[]
      }
      update_purchase_order_draft_atomic: {
        Args: {
          p_expected_delivery_date?: string | null
          p_items: Json
          p_notes?: string | null
          p_order_date?: string
          p_po_id: string
          p_subtotal?: number
          p_supplier_name?: string | null
          p_tax_amount?: number
          p_total_amount?: number
          p_updated_by: string
        }
        Returns: {
          id: string
          po_number: string
        }[]
      }
      create_purchase_order_atomic: {
        Args: {
          p_created_by: string
          p_expected_delivery_date?: string | null
          p_items: Json
          p_notes?: string | null
          p_order_date?: string
          p_status?: Database['public']['Enums']['po_status_enum']
          p_subtotal?: number
          p_supplier_code?: string | null
          p_supplier_id: string
          p_supplier_name?: string | null
          p_tax_amount?: number
          p_total_amount?: number
        }
        Returns: {
          id: string
          po_number: string
        }[]
      }
      get_next_invoice_number: {
        Args: { p_length?: number; p_prefix: string }
        Returns: string
      }
      get_product_batches_fifo_fefo: {
        Args: { p_method?: string; p_product_id: string; p_quantity: number }
        Returns: {
          available_qty: number
          batch_id: string
          batch_number: string
          expire_date: string
          purchase_price: number
          taken_qty: number
        }[]
      }
      has_permission: {
        Args: { p_action: string; p_module: string }
        Returns: boolean
      }
    }
    Enums: {
      batch_status_enum: "active" | "exhausted" | "expired"
      grn_status_enum: "partial" | "complete"
      payment_method_enum: "cash" | "transfer" | "credit" | "split"
      po_status_enum:
        | "draft"
        | "submitted"
        | "partial_received"
        | "fully_received"
        | "cancelled"
      stock_method_enum: "FIFO" | "FEFO"
      stock_movement_type_enum:
        | "purchase_in"
        | "sale_out"
        | "adjustment_in"
        | "adjustment_out"
        | "return_in"
        | "return_out"
      transaction_status_enum: "draft" | "completed" | "cancelled" | "partial"
      user_status_enum: "active" | "inactive" | "suspended"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">
type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      batch_status_enum: ["active", "exhausted", "expired"],
      grn_status_enum: ["partial", "complete"],
      payment_method_enum: ["cash", "transfer", "credit", "split"],
      po_status_enum: [
        "draft",
        "submitted",
        "partial_received",
        "fully_received",
        "cancelled",
      ],
      stock_method_enum: ["FIFO", "FEFO"],
      stock_movement_type_enum: [
        "purchase_in",
        "sale_out",
        "adjustment_in",
        "adjustment_out",
        "return_in",
        "return_out",
      ],
      transaction_status_enum: ["draft", "completed", "cancelled", "partial"],
      user_status_enum: ["active", "inactive", "suspended"],
    },
  },
} as const
