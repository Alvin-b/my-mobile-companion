export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          actor: string | null
          created_at: string
          details: string | null
          id: string
          timestamp: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          created_at?: string
          details?: string | null
          id: string
          timestamp?: string
        }
        Update: {
          action?: string
          actor?: string | null
          created_at?: string
          details?: string | null
          id?: string
          timestamp?: string
        }
        Relationships: []
      }
      broadcast_messages: {
        Row: {
          created_at: string
          id: string
          message: string
          sender: string | null
          target: string
          timestamp: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          message: string
          sender?: string | null
          target?: string
          timestamp?: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          sender?: string | null
          target?: string
          timestamp?: string
        }
        Relationships: []
      }
      cargo_packages: {
        Row: {
          billing_amount: number | null
          billing_currency: string | null
          billing_formula: string | null
          billing_rate: number | null
          cargo_category: string
          chargeable_weight: number | null
          collected_at: string | null
          collector_id: string | null
          collector_name: string | null
          collector_phone: string | null
          commission_employee_id: string | null
          consignee: string
          container_position: string | null
          cost: number | null
          created_at: string
          created_by: string | null
          descr: string | null
          description: string | null
          dest: string | null
          forward_destination_country: string | null
          id: string
          imported_at: string | null
          imported_by: string | null
          is_international_forwarding: boolean
          location: string | null
          manifest_data: NonNullable<Json>
          manifest_id: string | null
          manifest_line_date: string | null
          manifest_name: string | null
          manifest_signature: string | null
          mode: string | null
          origin: string | null
          package_photo_captured_at: string | null
          package_photo_captured_by: string | null
          package_photo_url: string | null
          paid_at: string | null
          payment_method: string | null
          payment_mode: string | null
          payment_ref: string | null
          payment_status: string
          pcs: number | null
          phone: string | null
          registered_at: string
          sales_rep: string | null
          signature_points: string | null
          status: string
          total_price_kes: number | null
          total_price_rmb: number | null
          total_price_usd: number | null
          tracking_number: string | null
          unit_price_usd: number | null
          updated_at: string
          volume_cbm: number | null
          warehouse_receipt_number: string | null
          warehouse_received_date: string | null
          weight: number | null
        }
        ComputedFields: never
        Insert: {
          billing_amount?: number | null
          billing_currency?: string | null
          billing_formula?: string | null
          billing_rate?: number | null
          cargo_category?: string
          chargeable_weight?: number | null
          collected_at?: string | null
          collector_id?: string | null
          collector_name?: string | null
          collector_phone?: string | null
          commission_employee_id?: string | null
          consignee: string
          container_position?: string | null
          cost?: number | null
          created_at?: string
          created_by?: string | null
          descr?: string | null
          description?: string | null
          dest?: string | null
          forward_destination_country?: string | null
          id?: string
          imported_at?: string | null
          imported_by?: string | null
          is_international_forwarding?: boolean
          location?: string | null
          manifest_data?: NonNullable<Json>
          manifest_id?: string | null
          manifest_line_date?: string | null
          manifest_name?: string | null
          manifest_signature?: string | null
          mode?: string | null
          origin?: string | null
          package_photo_captured_at?: string | null
          package_photo_captured_by?: string | null
          package_photo_url?: string | null
          paid_at?: string | null
          payment_method?: string | null
          payment_mode?: string | null
          payment_ref?: string | null
          payment_status?: string
          pcs?: number | null
          phone?: string | null
          registered_at?: string
          sales_rep?: string | null
          signature_points?: string | null
          status?: string
          total_price_kes?: number | null
          total_price_rmb?: number | null
          total_price_usd?: number | null
          tracking_number?: string | null
          unit_price_usd?: number | null
          updated_at?: string
          volume_cbm?: number | null
          warehouse_receipt_number?: string | null
          warehouse_received_date?: string | null
          weight?: number | null
        }
        Update: {
          billing_amount?: number | null
          billing_currency?: string | null
          billing_formula?: string | null
          billing_rate?: number | null
          cargo_category?: string
          chargeable_weight?: number | null
          collected_at?: string | null
          collector_id?: string | null
          collector_name?: string | null
          collector_phone?: string | null
          commission_employee_id?: string | null
          consignee?: string
          container_position?: string | null
          cost?: number | null
          created_at?: string
          created_by?: string | null
          descr?: string | null
          description?: string | null
          dest?: string | null
          forward_destination_country?: string | null
          id?: string
          imported_at?: string | null
          imported_by?: string | null
          is_international_forwarding?: boolean
          location?: string | null
          manifest_data?: NonNullable<Json>
          manifest_id?: string | null
          manifest_line_date?: string | null
          manifest_name?: string | null
          manifest_signature?: string | null
          mode?: string | null
          origin?: string | null
          package_photo_captured_at?: string | null
          package_photo_captured_by?: string | null
          package_photo_url?: string | null
          paid_at?: string | null
          payment_method?: string | null
          payment_mode?: string | null
          payment_ref?: string | null
          payment_status?: string
          pcs?: number | null
          phone?: string | null
          registered_at?: string
          sales_rep?: string | null
          signature_points?: string | null
          status?: string
          total_price_kes?: number | null
          total_price_rmb?: number | null
          total_price_usd?: number | null
          tracking_number?: string | null
          unit_price_usd?: number | null
          updated_at?: string
          volume_cbm?: number | null
          warehouse_receipt_number?: string | null
          warehouse_received_date?: string | null
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "cargo_packages_commission_employee_id_fkey"
            columns: ["commission_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_rules: {
        Row: {
          active: boolean
          created_at: string
          employee_id: string | null
          flat_amount: number | null
          id: string
          percentage: number | null
          role: Database["public"]["Enums"]["app_role"] | null
          trigger: Database["public"]["Enums"]["commission_trigger"]
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          employee_id?: string | null
          flat_amount?: number | null
          id?: string
          percentage?: number | null
          role?: Database["public"]["Enums"]["app_role"] | null
          trigger: Database["public"]["Enums"]["commission_trigger"]
        }
        Update: {
          active?: boolean
          created_at?: string
          employee_id?: string | null
          flat_amount?: number | null
          id?: string
          percentage?: number | null
          role?: Database["public"]["Enums"]["app_role"] | null
          trigger?: Database["public"]["Enums"]["commission_trigger"]
        }
        Relationships: [
          {
            foreignKeyName: "commission_rules_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      commissions: {
        Row: {
          amount: number
          approved_at: string | null
          approved_by: string | null
          cargo_package_id: string | null
          created_at: string
          employee_id: string
          id: string
          package_id: string | null
          payment_id: string | null
          percentage: number | null
          status: Database["public"]["Enums"]["commission_status"]
          trigger: Database["public"]["Enums"]["commission_trigger"]
        }
        ComputedFields: never
        Insert: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          cargo_package_id?: string | null
          created_at?: string
          employee_id: string
          id?: string
          package_id?: string | null
          payment_id?: string | null
          percentage?: number | null
          status?: Database["public"]["Enums"]["commission_status"]
          trigger: Database["public"]["Enums"]["commission_trigger"]
        }
        Update: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          cargo_package_id?: string | null
          created_at?: string
          employee_id?: string
          id?: string
          package_id?: string | null
          payment_id?: string | null
          percentage?: number | null
          status?: Database["public"]["Enums"]["commission_status"]
          trigger?: Database["public"]["Enums"]["commission_trigger"]
        }
        Relationships: [
          {
            foreignKeyName: "commissions_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          city: string | null
          created_at: string
          created_by: string | null
          default_address: string | null
          email: string | null
          full_name: string
          id: string
          is_active: boolean
          national_id: string | null
          notes: string | null
          phone: string
          updated_at: string
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          created_at?: string
          created_by?: string | null
          default_address?: string | null
          email?: string | null
          full_name: string
          id?: string
          is_active?: boolean
          national_id?: string | null
          notes?: string | null
          phone: string
          updated_at?: string
          whatsapp_number?: string | null
        }
        Update: {
          city?: string | null
          created_at?: string
          created_by?: string | null
          default_address?: string | null
          email?: string | null
          full_name?: string
          id?: string
          is_active?: boolean
          national_id?: string | null
          notes?: string | null
          phone?: string
          updated_at?: string
          whatsapp_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      deliveries: {
        Row: {
          collected_at: string
          collected_by_id_number: string | null
          collected_by_name: string
          collected_by_phone: string | null
          id: string
          package_id: string
          proof_photo_url: string | null
          relationship_to_customer: string | null
          released_by_employee_id: string | null
          signature_url: string | null
        }
        ComputedFields: never
        Insert: {
          collected_at?: string
          collected_by_id_number?: string | null
          collected_by_name: string
          collected_by_phone?: string | null
          id?: string
          package_id: string
          proof_photo_url?: string | null
          relationship_to_customer?: string | null
          released_by_employee_id?: string | null
          signature_url?: string | null
        }
        Update: {
          collected_at?: string
          collected_by_id_number?: string | null
          collected_by_name?: string
          collected_by_phone?: string | null
          id?: string
          package_id?: string
          proof_photo_url?: string | null
          relationship_to_customer?: string | null
          released_by_employee_id?: string | null
          signature_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deliveries_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliveries_released_by_employee_id_fkey"
            columns: ["released_by_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          commission_percentage: number
          created_at: string
          email: string | null
          employee_code: string
          full_name: string
          id: string
          is_active: boolean
          phone: string | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          commission_percentage?: number
          created_at?: string
          email?: string | null
          employee_code: string
          full_name: string
          id?: string
          is_active?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          commission_percentage?: number
          created_at?: string
          email?: string | null
          employee_code?: string
          full_name?: string
          id?: string
          is_active?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      finance_approvals: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision: string
          entity_id: string
          entity_type: string
          id: string
          note: string | null
          requested_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision: string
          entity_id: string
          entity_type: string
          id?: string
          note?: string | null
          requested_by?: string | null
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision?: string
          entity_id?: string
          entity_type?: string
          id?: string
          note?: string | null
          requested_by?: string | null
        }
        Relationships: []
      }
      finance_audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          entity_id: string | null
          entity_type: string
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type: string
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type?: string
          id?: string
        }
        Relationships: []
      }
      finance_expenses: {
        Row: {
          amount: number
          approved_at: string | null
          approved_by: string | null
          category: string
          created_at: string
          description: string | null
          etims_invoice_number: string | null
          expense_date: string
          id: string
          package_id: string | null
          payment_method: string | null
          receipt_url: string | null
          status: string
          submitted_by: string | null
          supplier_name: string
          supplier_pin: string | null
          tax_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          approved_at?: string | null
          approved_by?: string | null
          category: string
          created_at?: string
          description?: string | null
          etims_invoice_number?: string | null
          expense_date?: string
          id?: string
          package_id?: string | null
          payment_method?: string | null
          receipt_url?: string | null
          status?: string
          submitted_by?: string | null
          supplier_name: string
          supplier_pin?: string | null
          tax_amount?: number
          updated_at?: string
        }
        Update: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          category?: string
          created_at?: string
          description?: string | null
          etims_invoice_number?: string | null
          expense_date?: string
          id?: string
          package_id?: string | null
          payment_method?: string | null
          receipt_url?: string | null
          status?: string
          submitted_by?: string | null
          supplier_name?: string
          supplier_pin?: string | null
          tax_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "finance_expenses_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "cargo_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_invoice_items: {
        Row: {
          created_at: string
          description: string
          discount_amount: number
          id: string
          invoice_id: string
          item_class_code: string | null
          item_code: string | null
          item_seq: number | null
          line_total: number
          package_id: string | null
          packaging_unit_code: string
          quantity: number
          quantity_unit_code: string
          tax_amount: number
          tax_class_code: string
          tax_rate: number
          taxable_amount: number
          total_amount: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          discount_amount?: number
          id?: string
          invoice_id: string
          item_class_code?: string | null
          item_code?: string | null
          item_seq?: number | null
          line_total?: number
          package_id?: string | null
          packaging_unit_code?: string
          quantity?: number
          quantity_unit_code?: string
          tax_amount?: number
          tax_class_code?: string
          tax_rate?: number
          taxable_amount?: number
          total_amount?: number
          unit_price?: number
        }
        Update: {
          created_at?: string
          description?: string
          discount_amount?: number
          id?: string
          invoice_id?: string
          item_class_code?: string | null
          item_code?: string | null
          item_seq?: number | null
          line_total?: number
          package_id?: string | null
          packaging_unit_code?: string
          quantity?: number
          quantity_unit_code?: string
          tax_amount?: number
          tax_class_code?: string
          tax_rate?: number
          taxable_amount?: number
          total_amount?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "finance_invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "finance_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finance_invoice_items_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "cargo_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_invoices: {
        Row: {
          accepted_at: string | null
          approved_at: string | null
          approved_by: string | null
          created_at: string
          created_by: string | null
          credit_note_reason_code: string | null
          currency: string
          customer_address: string | null
          customer_email: string | null
          customer_name: string
          customer_phone: string | null
          customer_pin: string | null
          due_date: string | null
          etims_attempt_count: number
          etims_control_code: string | null
          etims_invoice_number: string | null
          etims_last_attempt_at: string | null
          etims_provider: string | null
          etims_receipt_type: string
          etims_response: Json | null
          etims_submission_id: string | null
          etims_transaction_type: string
          exchange_rate: number
          id: string
          invoice_number: string
          invoice_seq: number | null
          issue_date: string
          notes: string | null
          original_invoice_number: string | null
          package_ids: NonNullable<Json>
          payment_method: string | null
          payment_type_code: string
          receipt_label: string | null
          receipt_number: number | null
          rejection_reason: string | null
          scu_id: string | null
          scu_internal_data: string | null
          scu_qr_url: string | null
          scu_receipt_date: string | null
          scu_receipt_number: number | null
          scu_receipt_signature: string | null
          scu_total_receipt_counter: number | null
          status: string
          submitted_at: string | null
          subtotal: number
          tax_amount: number
          tax_amount_a: number
          tax_amount_b: number
          tax_amount_c: number
          tax_amount_d: number
          tax_amount_e: number
          tax_rate: number
          taxable_amount_a: number
          taxable_amount_b: number
          taxable_amount_c: number
          taxable_amount_d: number
          taxable_amount_e: number
          total: number
          total_discount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          credit_note_reason_code?: string | null
          currency?: string
          customer_address?: string | null
          customer_email?: string | null
          customer_name: string
          customer_phone?: string | null
          customer_pin?: string | null
          due_date?: string | null
          etims_attempt_count?: number
          etims_control_code?: string | null
          etims_invoice_number?: string | null
          etims_last_attempt_at?: string | null
          etims_provider?: string | null
          etims_receipt_type?: string
          etims_response?: Json | null
          etims_submission_id?: string | null
          etims_transaction_type?: string
          exchange_rate?: number
          id?: string
          invoice_number: string
          invoice_seq?: number | null
          issue_date?: string
          notes?: string | null
          original_invoice_number?: string | null
          package_ids?: NonNullable<Json>
          payment_method?: string | null
          payment_type_code?: string
          receipt_label?: string | null
          receipt_number?: number | null
          rejection_reason?: string | null
          scu_id?: string | null
          scu_internal_data?: string | null
          scu_qr_url?: string | null
          scu_receipt_date?: string | null
          scu_receipt_number?: number | null
          scu_receipt_signature?: string | null
          scu_total_receipt_counter?: number | null
          status?: string
          submitted_at?: string | null
          subtotal?: number
          tax_amount?: number
          tax_amount_a?: number
          tax_amount_b?: number
          tax_amount_c?: number
          tax_amount_d?: number
          tax_amount_e?: number
          tax_rate?: number
          taxable_amount_a?: number
          taxable_amount_b?: number
          taxable_amount_c?: number
          taxable_amount_d?: number
          taxable_amount_e?: number
          total?: number
          total_discount?: number
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          credit_note_reason_code?: string | null
          currency?: string
          customer_address?: string | null
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string | null
          customer_pin?: string | null
          due_date?: string | null
          etims_attempt_count?: number
          etims_control_code?: string | null
          etims_invoice_number?: string | null
          etims_last_attempt_at?: string | null
          etims_provider?: string | null
          etims_receipt_type?: string
          etims_response?: Json | null
          etims_submission_id?: string | null
          etims_transaction_type?: string
          exchange_rate?: number
          id?: string
          invoice_number?: string
          invoice_seq?: number | null
          issue_date?: string
          notes?: string | null
          original_invoice_number?: string | null
          package_ids?: NonNullable<Json>
          payment_method?: string | null
          payment_type_code?: string
          receipt_label?: string | null
          receipt_number?: number | null
          rejection_reason?: string | null
          scu_id?: string | null
          scu_internal_data?: string | null
          scu_qr_url?: string | null
          scu_receipt_date?: string | null
          scu_receipt_number?: number | null
          scu_receipt_signature?: string | null
          scu_total_receipt_counter?: number | null
          status?: string
          submitted_at?: string | null
          subtotal?: number
          tax_amount?: number
          tax_amount_a?: number
          tax_amount_b?: number
          tax_amount_c?: number
          tax_amount_d?: number
          tax_amount_e?: number
          tax_rate?: number
          taxable_amount_a?: number
          taxable_amount_b?: number
          taxable_amount_c?: number
          taxable_amount_d?: number
          taxable_amount_e?: number
          total?: number
          total_discount?: number
          updated_at?: string
        }
        Relationships: []
      }
      finance_month_closes: {
        Row: {
          closed_at: string | null
          closed_by: string | null
          commissions: number
          created_at: string
          expenses: number
          id: string
          net_profit: number
          note: string | null
          period: string
          revenue: number
          status: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          closed_by?: string | null
          commissions?: number
          created_at?: string
          expenses?: number
          id?: string
          net_profit?: number
          note?: string | null
          period: string
          revenue?: number
          status?: string
        }
        Update: {
          closed_at?: string | null
          closed_by?: string | null
          commissions?: number
          created_at?: string
          expenses?: number
          id?: string
          net_profit?: number
          note?: string | null
          period?: string
          revenue?: number
          status?: string
        }
        Relationships: []
      }
      finance_receipt_counters: {
        Row: {
          label: string
          last_number: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          label: string
          last_number?: number
          updated_at?: string
        }
        Update: {
          label?: string
          last_number?: number
          updated_at?: string
        }
        Relationships: []
      }
      finance_settings: {
        Row: {
          branch_name: string | null
          etims_business_id: string | null
          etims_last_checked_at: string | null
          etims_mode: string
          etims_provider: string
          etims_status: string
          id: boolean
          invoice_prefix: string
          kra_pin: string | null
          legal_name: string | null
          updated_at: string
          updated_by: string | null
          vat_registered: boolean
        }
        ComputedFields: never
        Insert: {
          branch_name?: string | null
          etims_business_id?: string | null
          etims_last_checked_at?: string | null
          etims_mode?: string
          etims_provider?: string
          etims_status?: string
          id?: boolean
          invoice_prefix?: string
          kra_pin?: string | null
          legal_name?: string | null
          updated_at?: string
          updated_by?: string | null
          vat_registered?: boolean
        }
        Update: {
          branch_name?: string | null
          etims_business_id?: string | null
          etims_last_checked_at?: string | null
          etims_mode?: string
          etims_provider?: string
          etims_status?: string
          id?: boolean
          invoice_prefix?: string
          kra_pin?: string | null
          legal_name?: string | null
          updated_at?: string
          updated_by?: string | null
          vat_registered?: boolean
        }
        Relationships: []
      }
      manifest_imports: {
        Row: {
          category: string
          duplicate_rows: number
          id: string
          imported_at: string
          imported_by: string | null
          imported_rows: number
          invalid_rows: number
          notes: NonNullable<Json>
          source_file_name: string
          total_rows: number
        }
        ComputedFields: never
        Insert: {
          category: string
          duplicate_rows?: number
          id: string
          imported_at?: string
          imported_by?: string | null
          imported_rows?: number
          invalid_rows?: number
          notes?: NonNullable<Json>
          source_file_name: string
          total_rows?: number
        }
        Update: {
          category?: string
          duplicate_rows?: number
          id?: string
          imported_at?: string
          imported_by?: string | null
          imported_rows?: number
          invalid_rows?: number
          notes?: NonNullable<Json>
          source_file_name?: string
          total_rows?: number
        }
        Relationships: []
      }
      notifications: {
        Row: {
          audience: Database["public"]["Enums"]["notification_audience"]
          body: string | null
          created_at: string
          data: Json | null
          employee_id: string | null
          id: string
          read_at: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          audience?: Database["public"]["Enums"]["notification_audience"]
          body?: string | null
          created_at?: string
          data?: Json | null
          employee_id?: string | null
          id?: string
          read_at?: string | null
          title: string
        }
        Update: {
          audience?: Database["public"]["Enums"]["notification_audience"]
          body?: string | null
          created_at?: string
          data?: Json | null
          employee_id?: string | null
          id?: string
          read_at?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      package_images: {
        Row: {
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["image_kind"]
          package_id: string
          uploaded_by: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["image_kind"]
          package_id: string
          uploaded_by?: string | null
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["image_kind"]
          package_id?: string
          uploaded_by?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "package_images_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "package_images_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      package_status_history: {
        Row: {
          changed_by_employee_id: string | null
          created_at: string
          from_status: Database["public"]["Enums"]["package_status"] | null
          id: string
          notes: string | null
          package_id: string
          to_status: Database["public"]["Enums"]["package_status"]
        }
        ComputedFields: never
        Insert: {
          changed_by_employee_id?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["package_status"] | null
          id?: string
          notes?: string | null
          package_id: string
          to_status: Database["public"]["Enums"]["package_status"]
        }
        Update: {
          changed_by_employee_id?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["package_status"] | null
          id?: string
          notes?: string | null
          package_id?: string
          to_status?: Database["public"]["Enums"]["package_status"]
        }
        Relationships: [
          {
            foreignKeyName: "package_status_history_changed_by_employee_id_fkey"
            columns: ["changed_by_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "package_status_history_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      packages: {
        Row: {
          amount_due: number | null
          barcode: string | null
          bin_code: string | null
          category: string | null
          cleared_at: string | null
          collected_at: string | null
          courier: string | null
          created_at: string
          currency: string
          customer_id: string | null
          description: string | null
          destination_city: string | null
          external_barcode: string | null
          height_cm: number | null
          id: string
          intake_photo_url: string | null
          length_cm: number | null
          ocr_confidence: number | null
          ocr_payload: Json | null
          qr_code_token: string
          ready_at: string | null
          received_at: string
          received_by_employee_id: string | null
          shelf_id: string | null
          special_notes: string | null
          status: Database["public"]["Enums"]["package_status"]
          supplier: string | null
          tracking_number: string
          updated_at: string
          verified_at: string | null
          warehouse_id: string | null
          weight_kg: number | null
          width_cm: number | null
        }
        ComputedFields: never
        Insert: {
          amount_due?: number | null
          barcode?: string | null
          bin_code?: string | null
          category?: string | null
          cleared_at?: string | null
          collected_at?: string | null
          courier?: string | null
          created_at?: string
          currency?: string
          customer_id?: string | null
          description?: string | null
          destination_city?: string | null
          external_barcode?: string | null
          height_cm?: number | null
          id?: string
          intake_photo_url?: string | null
          length_cm?: number | null
          ocr_confidence?: number | null
          ocr_payload?: Json | null
          qr_code_token?: string
          ready_at?: string | null
          received_at?: string
          received_by_employee_id?: string | null
          shelf_id?: string | null
          special_notes?: string | null
          status?: Database["public"]["Enums"]["package_status"]
          supplier?: string | null
          tracking_number?: string
          updated_at?: string
          verified_at?: string | null
          warehouse_id?: string | null
          weight_kg?: number | null
          width_cm?: number | null
        }
        Update: {
          amount_due?: number | null
          barcode?: string | null
          bin_code?: string | null
          category?: string | null
          cleared_at?: string | null
          collected_at?: string | null
          courier?: string | null
          created_at?: string
          currency?: string
          customer_id?: string | null
          description?: string | null
          destination_city?: string | null
          external_barcode?: string | null
          height_cm?: number | null
          id?: string
          intake_photo_url?: string | null
          length_cm?: number | null
          ocr_confidence?: number | null
          ocr_payload?: Json | null
          qr_code_token?: string
          ready_at?: string | null
          received_at?: string
          received_by_employee_id?: string | null
          shelf_id?: string | null
          special_notes?: string | null
          status?: Database["public"]["Enums"]["package_status"]
          supplier?: string | null
          tracking_number?: string
          updated_at?: string
          verified_at?: string | null
          warehouse_id?: string | null
          weight_kg?: number | null
          width_cm?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "packages_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_received_by_employee_id_fkey"
            columns: ["received_by_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_shelf_id_fkey"
            columns: ["shelf_id"]
            isOneToOne: false
            referencedRelation: "warehouse_shelves"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_warehouse_id_fkey"
            columns: ["warehouse_id"]
            isOneToOne: false
            referencedRelation: "warehouses"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_allocations: {
        Row: {
          allocated_amount: number
          created_at: string
          id: string
          linked_at: string
          linked_by: string | null
          notification_number: string | null
          order_id: string
          payment_notification_id: string
          tracking_number: string
        }
        ComputedFields: never
        Insert: {
          allocated_amount: number
          created_at?: string
          id: string
          linked_at?: string
          linked_by?: string | null
          notification_number?: string | null
          order_id: string
          payment_notification_id: string
          tracking_number: string
        }
        Update: {
          allocated_amount?: number
          created_at?: string
          id?: string
          linked_at?: string
          linked_by?: string | null
          notification_number?: string | null
          order_id?: string
          payment_notification_id?: string
          tracking_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_allocations_payment_notification_id_fkey"
            columns: ["payment_notification_id"]
            isOneToOne: false
            referencedRelation: "payment_notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_control_audit: {
        Row: {
          actor_employee_id: string | null
          after_record: NonNullable<Json>
          before_record: NonNullable<Json>
          created_at: string
          id: string
          payment_notification_id: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          actor_employee_id?: string | null
          after_record: NonNullable<Json>
          before_record: NonNullable<Json>
          created_at?: string
          id?: string
          payment_notification_id: string
          reason: string
        }
        Update: {
          actor_employee_id?: string | null
          after_record?: NonNullable<Json>
          before_record?: NonNullable<Json>
          created_at?: string
          id?: string
          payment_notification_id?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_control_audit_actor_employee_id_fkey"
            columns: ["actor_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_notifications: {
        Row: {
          account_reference: string | null
          amount: number | null
          checkout_request_id: string | null
          created_at: string
          evidence_type: string
          id: string
          image_url: string | null
          merchant_request_id: string | null
          mpesa_receipt: string | null
          notification_number: string
          result_code: number | null
          result_desc: string | null
          sender_phone: string | null
          status: string
          text_content: string | null
          timestamp: string | null
          updated_at: string
          uploaded_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          account_reference?: string | null
          amount?: number | null
          checkout_request_id?: string | null
          created_at?: string
          evidence_type: string
          id: string
          image_url?: string | null
          merchant_request_id?: string | null
          mpesa_receipt?: string | null
          notification_number: string
          result_code?: number | null
          result_desc?: string | null
          sender_phone?: string | null
          status?: string
          text_content?: string | null
          timestamp?: string | null
          updated_at?: string
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Update: {
          account_reference?: string | null
          amount?: number | null
          checkout_request_id?: string | null
          created_at?: string
          evidence_type?: string
          id?: string
          image_url?: string | null
          merchant_request_id?: string | null
          mpesa_receipt?: string | null
          notification_number?: string
          result_code?: number | null
          result_desc?: string | null
          sender_phone?: string | null
          status?: string
          text_content?: string | null
          timestamp?: string | null
          updated_at?: string
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          checkout_request_id: string | null
          created_at: string
          currency: string
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          mpesa_receipt: string | null
          package_id: string
          paid_at: string | null
          phone: string | null
          receipt_url: string | null
          received_by_employee_id: string | null
          status: Database["public"]["Enums"]["payment_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          checkout_request_id?: string | null
          created_at?: string
          currency?: string
          id?: string
          method: Database["public"]["Enums"]["payment_method"]
          mpesa_receipt?: string | null
          package_id: string
          paid_at?: string | null
          phone?: string | null
          receipt_url?: string | null
          received_by_employee_id?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
        }
        Update: {
          amount?: number
          checkout_request_id?: string | null
          created_at?: string
          currency?: string
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          mpesa_receipt?: string | null
          package_id?: string
          paid_at?: string | null
          phone?: string | null
          receipt_url?: string | null
          received_by_employee_id?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_received_by_employee_id_fkey"
            columns: ["received_by_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          biometric_enabled: boolean
          created_at: string
          email: string | null
          id: string
          is_active: boolean
          name: string | null
          pin_hash: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          biometric_enabled?: boolean
          created_at?: string
          email?: string | null
          id: string
          is_active?: boolean
          name?: string | null
          pin_hash?: string | null
          updated_at?: string
        }
        Update: {
          biometric_enabled?: boolean
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          name?: string | null
          pin_hash?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      staff_permissions: {
        Row: {
          created_at: string
          employee_id: string
          permissions: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          employee_id: string
          permissions?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          employee_id?: string
          permissions?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_permissions_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: true
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      warehouse_bins: {
        Row: {
          code: string
          created_at: string
          id: string
          is_occupied: boolean
          shelf_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_occupied?: boolean
          shelf_id: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_occupied?: boolean
          shelf_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "warehouse_bins_shelf_id_fkey"
            columns: ["shelf_id"]
            isOneToOne: false
            referencedRelation: "warehouse_shelves"
            referencedColumns: ["id"]
          },
        ]
      }
      warehouse_shelves: {
        Row: {
          capacity: number | null
          code: string
          created_at: string
          id: string
          section: string | null
          warehouse_id: string
        }
        ComputedFields: never
        Insert: {
          capacity?: number | null
          code: string
          created_at?: string
          id?: string
          section?: string | null
          warehouse_id: string
        }
        Update: {
          capacity?: number | null
          code?: string
          created_at?: string
          id?: string
          section?: string | null
          warehouse_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "warehouse_shelves_warehouse_id_fkey"
            columns: ["warehouse_id"]
            isOneToOne: false
            referencedRelation: "warehouses"
            referencedColumns: ["id"]
          },
        ]
      }
      warehouses: {
        Row: {
          city: string | null
          code: string
          created_at: string
          id: string
          is_active: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          city?: string | null
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      whatsapp_logs: {
        Row: {
          created_at: string
          customer_id: string | null
          error: string | null
          id: string
          package_id: string | null
          payload: Json | null
          provider_message_id: string | null
          status: string
          template: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id?: string | null
          error?: string | null
          id?: string
          package_id?: string | null
          payload?: Json | null
          provider_message_id?: string | null
          status?: string
          template: string
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          error?: string | null
          id?: string
          package_id?: string | null
          payload?: Json | null
          provider_message_id?: string | null
          status?: string
          template?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_logs_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_logs_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      commission_rates: {
        Row: {
          active: boolean | null
          created_at: string | null
          employee_id: string | null
          flat_amount: number | null
          id: string | null
          percentage: number | null
          role: Database["public"]["Enums"]["app_role"] | null
          trigger: Database["public"]["Enums"]["commission_trigger"] | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          created_at?: string | null
          employee_id?: string | null
          flat_amount?: number | null
          id?: string | null
          percentage?: number | null
          role?: Database["public"]["Enums"]["app_role"] | null
          trigger?: Database["public"]["Enums"]["commission_trigger"] | null
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          employee_id?: string | null
          flat_amount?: number | null
          id?: string | null
          percentage?: number | null
          role?: Database["public"]["Enums"]["app_role"] | null
          trigger?: Database["public"]["Enums"]["commission_trigger"] | null
        }
        Relationships: [
          {
            foreignKeyName: "commission_rules_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      admin_unlink_payment_allocation: {
        Args: {
          _actor_employee_id: string
          _allocation_id: string
          _reason: string
        }
        Returns: Json
      }
      apply_mpesa_payment: {
        Args: {
          _amount: number
          _checkout_request_id: string
          _notification_id: string
          _phone: string
          _receipt: string
          _result_desc: string
          _tracking_number: string
        }
        Returns: string
      }
      approve_commission: {
        Args: { _id: string }
        Returns: {
          amount: number
          approved_at: string | null
          approved_by: string | null
          cargo_package_id: string | null
          created_at: string
          employee_id: string
          id: string
          package_id: string | null
          payment_id: string | null
          percentage: number | null
          status: Database["public"]["Enums"]["commission_status"]
          trigger: Database["public"]["Enums"]["commission_trigger"]
        }
        SetofOptions: {
          from: "*"
          to: "commissions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_cargo_commission_if_eligible: {
        Args: { _package_id: string }
        Returns: undefined
      }
      finance_close_month: {
        Args: { _note?: string; _period: string }
        Returns: {
          closed_at: string | null
          closed_by: string | null
          commissions: number
          created_at: string
          expenses: number
          id: string
          net_profit: number
          note: string | null
          period: string
          revenue: number
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "finance_month_closes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      generate_tracking_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_finance_manager: { Args: { _user_id: string }; Returns: boolean }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      link_payment_allocations: {
        Args: {
          _allocations: Json
          _linked_by?: string
          _payment_notification_id: string
        }
        Returns: Json
      }
      mark_commission_paid: {
        Args: { _id: string; _reference: string }
        Returns: {
          amount: number
          approved_at: string | null
          approved_by: string | null
          cargo_package_id: string | null
          created_at: string
          employee_id: string
          id: string
          package_id: string | null
          payment_id: string | null
          percentage: number | null
          status: Database["public"]["Enums"]["commission_status"]
          trigger: Database["public"]["Enums"]["commission_trigger"]
        }
        SetofOptions: {
          from: "*"
          to: "commissions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      recalculate_cargo_payment_state: {
        Args: { _package_id: string }
        Returns: undefined
      }
      reconcile_finance_invoice_package: {
        Args: { _package_id: string }
        Returns: undefined
      }
      release_cargo_package: {
        Args: {
          _actor?: string
          _actor_employee_id: string
          _package_id: string
        }
        Returns: Json
      }
      resolve_employee_for_cargo: {
        Args: { _sales_rep: string }
        Returns: {
          commission_percentage: number
          created_at: string
          email: string | null
          employee_code: string
          full_name: string
          id: string
          is_active: boolean
          phone: string | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "employees"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      sync_finance_invoice_package_states: {
        Args: { _invoice_id: string }
        Returns: undefined
      }
      transition_package_status: {
        Args: {
          _by?: string
          _notes?: string
          _package_id: string
          _to: Database["public"]["Enums"]["package_status"]
        }
        Returns: {
          amount_due: number | null
          barcode: string | null
          bin_code: string | null
          category: string | null
          cleared_at: string | null
          collected_at: string | null
          courier: string | null
          created_at: string
          currency: string
          customer_id: string | null
          description: string | null
          destination_city: string | null
          external_barcode: string | null
          height_cm: number | null
          id: string
          intake_photo_url: string | null
          length_cm: number | null
          ocr_confidence: number | null
          ocr_payload: Json | null
          qr_code_token: string
          ready_at: string | null
          received_at: string
          received_by_employee_id: string | null
          shelf_id: string | null
          special_notes: string | null
          status: Database["public"]["Enums"]["package_status"]
          supplier: string | null
          tracking_number: string
          updated_at: string
          verified_at: string | null
          warehouse_id: string | null
          weight_kg: number | null
          width_cm: number | null
        }
        SetofOptions: {
          from: "*"
          to: "packages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "sales_manager"
        | "logistics_manager"
        | "sales_rep"
        | "sr"
        | "lm"
        | "sm"
        | "finance_manager"
      commission_status: "pending" | "approved" | "paid"
      commission_trigger: "received" | "payment" | "delivery"
      image_kind:
        | "sticker"
        | "extra"
        | "proof_of_collection"
        | "qr"
        | "signature"
      notification_audience: "admin" | "employee" | "customer"
      package_status:
        | "received"
        | "verified"
        | "awaiting_payment"
        | "paid"
        | "ready_for_collection"
        | "collected"
        | "cleared"
      payment_method: "mpesa_stk" | "mpesa_manual" | "cash" | "bank"
      payment_status: "pending" | "paid" | "failed" | "refunded" | "cancelled"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "admin",
        "sales_manager",
        "logistics_manager",
        "sales_rep",
        "sr",
        "lm",
        "sm",
        "finance_manager",
      ],
      commission_status: ["pending", "approved", "paid"],
      commission_trigger: ["received", "payment", "delivery"],
      image_kind: [
        "sticker",
        "extra",
        "proof_of_collection",
        "qr",
        "signature",
      ],
      notification_audience: ["admin", "employee", "customer"],
      package_status: [
        "received",
        "verified",
        "awaiting_payment",
        "paid",
        "ready_for_collection",
        "collected",
        "cleared",
      ],
      payment_method: ["mpesa_stk", "mpesa_manual", "cash", "bank"],
      payment_status: ["pending", "paid", "failed", "refunded", "cancelled"],
    },
  },
} as const
