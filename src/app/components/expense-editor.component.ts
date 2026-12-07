import { CommonModule } from "@angular/common";
import {
    AfterViewInit,
    ChangeDetectorRef,
    Component,
    computed,
    effect,
    ElementRef,
    inject,
    input,
    OnInit,
    viewChild,
} from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { MatBottomSheet } from "@angular/material/bottom-sheet";
import {
    MatButtonToggleChange,
    MatButtonToggleModule,
} from "@angular/material/button-toggle";
import { MatCardModule } from "@angular/material/card";
import { provideNativeDateAdapter } from "@angular/material/core";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { Store } from "@ngrx/store";
import { uniq, values } from "lodash-es";

import { DEFAULT_CATEGORY, SubCategory } from "../models/category.model";
import { Expense, SplitType } from "../models/expense.model";
import { GroupType } from "../models/group.model";
import { ToolbarConfigurationService } from "../services/toolbar-configuration.service";
import { ExpenseAction } from "../store/expense/expense.action";
import { ExpenseSelector } from "../store/expense/expense.selector";
import { GroupSelector } from "../store/group/group.selector";

import { DisableControlDirective } from "./shared/disable-control.directive";
import { LayoutComponent } from "./shared/layout.component";
import { CategorySelectorComponent } from "./widgets/category-selector.component";
import { PaidByShareComponent } from "./widgets/paid-by-share.component";
import { MatButtonModule } from "@angular/material/button";

@Component({
    selector: "app-add-expense",
    imports: [
        CommonModule,
        MatCardModule,
        MatIconModule,
        MatFormFieldModule,
        ReactiveFormsModule,
        MatInputModule,
        MatSelectModule,
        MatDatepickerModule,
        MatButtonToggleModule,
        LayoutComponent,
        MatButtonModule,
        DisableControlDirective,
    ],
    providers: [provideNativeDateAdapter()],
    template: `
        <app-layout headerHeight="48px">
            <div section="header" class="header-section">
                <h2>
                    {{ expenseId() ? "Update" : "Add" }}
                    {{ isInvestment ? "Investment" : "Expense" }}
                </h2>
                @if (expenseId()) {
                    <button mat-mini-fab color="secondary" (click)="delete()">
                        <mat-icon color="warn">delete</mat-icon>
                    </button>
                }
            </div>
            <div section="detail" class="detail-section">
                <form [formGroup]="form">
                    <div class="row">
                        <mat-form-field>
                            <mat-label>{{
                                isInvestment ? "Invested by" : "Paid by"
                            }}</mat-label>
                            <mat-select
                                [formControl]="form.controls.paidBy"
                                [appDisableControl]="isInvestment"
                            >
                                @for (
                                    member of $group()?.activeMembers;
                                    track member.id
                                ) {
                                    <mat-option [value]="member.id">
                                        {{ member.name }}
                                    </mat-option>
                                }
                            </mat-select>
                        </mat-form-field>
                        <mat-form-field>
                            <input
                                matInput
                                [matDatepicker]="dp"
                                [formControl]="form.controls.expenseDate"
                            />
                            <mat-datepicker-toggle
                                matIconSuffix
                                [for]="dp"
                            ></mat-datepicker-toggle>
                            <mat-datepicker #dp></mat-datepicker>
                        </mat-form-field>
                    </div>

                    <mat-form-field>
                        <input
                            matInput
                            [placeholder]="
                                isInvestment
                                    ? 'What did you invest in?'
                                    : 'What is this expense for?'
                            "
                            [formControl]="form.controls.description"
                            #focusInput
                        />
                    </mat-form-field>
                    <mat-form-field>
                        <input
                            matInput
                            [placeholder]="
                                isInvestment
                                    ? 'Where did you invest this?'
                                    : 'Where did you pay this?'
                            "
                            [formControl]="form.controls.where"
                        />
                    </mat-form-field>

                    @if (
                        form.controls.groupType.value === groupType.SpiltExpense
                    ) {
                        <div class="shares-tab">
                            <mat-button-toggle-group
                                [(value)]="selectedSplitType"
                                hideSingleSelectionIndicator="true"
                                (change)="onSplitTypeChanged($event)"
                            >
                                <mat-button-toggle [value]="splitType.Equally"
                                    >Split equally</mat-button-toggle
                                >
                                <mat-button-toggle [value]="splitType.ByShare"
                                    >By share</mat-button-toggle
                                >
                            </mat-button-toggle-group>
                        </div>
                    }

                    @if (isInvestment) {
                        <mat-form-field>
                            <mat-label>Asset class</mat-label>
                            <mat-select
                                [formControl]="form.controls.assetClass"
                                (selectionChange)="
                                    onAssetClassChange($event.value)
                                "
                            >
                                @for (
                                    category of $group()?.categories;
                                    track category.id
                                ) {
                                    <mat-option [value]="category.id">
                                        {{ category.subCategories[0]?.icon }}
                                        {{ category.name }}
                                    </mat-option>
                                }
                            </mat-select>
                        </mat-form-field>
                    }

                    <div class="row" [class.single]="isInvestment">
                        <mat-form-field appearance="fill" floatLabel="always">
                            <mat-label>Amount</mat-label>
                            <span matTextPrefix>&#8377;</span>
                            <input
                                class="amount-input"
                                matInput
                                type="number"
                                placeholder="0.00"
                                [readonly]="
                                    selectedSplitType !== splitType.Equally
                                "
                                [formControl]="form.controls.amount"
                                (change)="onAmountChange()"
                                (click)="onSplitTypeChanged()"
                                (keyup)="onSplitTypeChanged()"
                            />
                        </mat-form-field>
                        @if (!isInvestment) {
                            <mat-form-field>
                                <mat-label>Category</mat-label>
                                <input
                                    matInput
                                    [formControl]="form.controls.category"
                                    (click)="openCategorySheet()"
                                    (keyup)="openCategorySheet()"
                                    readonly
                                />
                                <mat-icon
                                    matSuffix
                                    (click)="openCategorySheet()"
                                    >arrow_drop_down</mat-icon
                                >
                            </mat-form-field>
                        }
                    </div>

                    @if (isInvestment) {
                        <mat-form-field appearance="fill" floatLabel="always">
                            <mat-label>Current value (optional)</mat-label>
                            <span matTextPrefix>&#8377;</span>
                            <input
                                class="amount-input"
                                matInput
                                type="number"
                                placeholder="0.00"
                                [formControl]="form.controls.currentValue"
                            />
                        </mat-form-field>
                    }
                </form>

                @if (form.controls.groupType.value === groupType.SpiltExpense) {
                    <div class="shares">
                        @for (
                            member of $group()?.activeMembers;
                            track member.id
                        ) {
                            @if (userShare[member.id] > 0) {
                                <div
                                    class="shares-share"
                                    (click)="onSplitTypeChanged()"
                                >
                                    <span>{{ member.name }}</span>
                                    <span
                                        >&#8377;{{
                                            userShare[member.id] || 0
                                                | number: "1.2-2"
                                        }}</span
                                    >
                                </div>
                            }
                        }
                    </div>
                }
            </div>
        </app-layout>
    `,
    styles: [
        `
            .mat-button-toggle-group {
                border-radius: 16px;
                width: 100%;
            }

            .mat-button-toggle {
                flex: 1;
            }

            .header-section {
                display: grid;
                grid-template-columns: 1fr auto 1fr;
                align-items: center;

                h2 {
                    grid-column: 2;
                    margin: 0;
                }

                button {
                    grid-column: 3;
                    justify-self: end;
                    z-index: 10;
                }
            }

            .detail-section {
                .row {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    grid-gap: 16px;

                    &.single {
                        grid-template-columns: 1fr;
                    }
                }

                .amount-input {
                    text-align: right;
                }

                .shares-tab {
                    display: flex;
                    padding-bottom: 24px;
                    justify-content: center;
                }

                .shares {
                    display: flex;
                    flex-direction: column;
                    width: 100%;

                    &-share {
                        display: flex;
                        justify-content: space-between;
                    }
                }
            }
        `,
    ],
})
export class ExpenseEditorComponent implements OnInit, AfterViewInit {
    private readonly bottomSheet = inject(MatBottomSheet);
    private readonly formBuilder = inject(FormBuilder);
    private readonly toolbar = inject(ToolbarConfigurationService);
    private readonly store = inject(Store);
    private readonly cdr = inject(ChangeDetectorRef);

    private selectedSubCategory = DEFAULT_CATEGORY.subCategories[0];

    protected readonly groupType = GroupType;
    protected readonly splitType = SplitType;
    protected selectedSplitType = SplitType.Equally;
    protected userShare: Record<string, number> = {};
    protected readonly form = this.formBuilder.group({
        id: "",
        groupId: "",
        groupType: this.groupType.ExpenseTracker,
        description: ["", Validators.required],
        where: [""],
        amount: this.formBuilder.control<number | null>(null, {
            validators: [Validators.required],
        }),
        category: this.selectedSubCategory?.name,
        currentValue: this.formBuilder.control<number | null>(null),
        assetClass: this.formBuilder.control<number | null>(null),
        paidBy: ["", Validators.required],
        expenseDate: [new Date(), Validators.required],
    });

    protected readonly expenseId = input<string>("");
    protected readonly groupId = input.required<string>();
    protected readonly focusInput = viewChild("focusInput", {
        read: ElementRef,
    });

    protected readonly $group = computed(() =>
        this.store.selectSignal(GroupSelector.selectGroup(this.groupId()))(),
    );

    protected get isInvestment(): boolean {
        return this.form.controls.groupType.value === GroupType.Investment;
    }

    constructor() {
        effect(
            () => {
                const group = this.$group();
                const expense = this.store.selectSignal(
                    ExpenseSelector.selectExpense(this.expenseId()),
                )();
                const subCategory = group?.categories
                    .flatMap((category) => category.subCategories)
                    .find((subCat) => subCat.id === expense?.category);
                if (subCategory) {
                    this.selectedSubCategory = subCategory;
                }

                // investments pick an asset class (a category) instead of a sub category
                let assetClass = group?.categories.find((category) =>
                    category.subCategories.some(
                        (subCat) => subCat.id === this.selectedSubCategory.id,
                    ),
                );
                if (
                    group?.groupType === GroupType.Investment &&
                    !assetClass &&
                    group.categories.length
                ) {
                    assetClass = group.categories[0];
                    this.selectedSubCategory = assetClass.subCategories[0];
                }

                this.userShare = expense?.usersShare ?? {};
                this.form.patchValue({
                    ...expense,
                    currentValue: expense?.currentValue ?? null,
                    category: this.selectedSubCategory.name,
                    assetClass: assetClass?.id ?? null,
                    paidBy: expense ? expense.paidBy : group?.currentMember.id,
                    groupId: group?.id,
                    groupType: group?.groupType,
                });

                if (uniq(values(expense?.usersShare)).length > 1) {
                    this.selectedSplitType = this.splitType.ByShare;
                }
            },
            {
                allowSignalWrites: true,
            },
        );
    }

    ngOnInit(): void {
        this.toolbar.configure({
            back: { visible: () => true },
            actionBtns: [
                {
                    position: "right",
                    color: "primary",
                    label: "Submit",
                    visible: () => !this.expenseId(),
                    disabled: () => this.form.invalid || !this.form.dirty,
                    action: () => this.submit(),
                },
                {
                    position: "right",
                    color: "primary",
                    visible: () => !!this.expenseId(),
                    label: "Update",
                    disabled: () => this.form.invalid || !this.form.dirty,
                    action: () => this.submit(),
                },
            ],
        });
    }

    ngAfterViewInit(): void {
        this.focusInput()?.nativeElement.focus();
        this.cdr.detectChanges();
    }

    onSplitTypeChanged(event?: MatButtonToggleChange) {
        const type = event?.source.value ?? this.selectedSplitType;
        if (type === this.splitType.ByShare) {
            this.bottomSheet
                .open(PaidByShareComponent, {
                    disableClose: true,
                    data: {
                        members: this.$group()?.activeMembers ?? [],
                        userShare: { ...this.userShare },
                    },
                })
                .afterDismissed()
                .subscribe((userShare) => {
                    this.userShare = userShare;
                    const sum = values(userShare).reduce(
                        (acc, share) => acc + share,
                        0,
                    );
                    this.form.controls.amount.setValue(sum);
                    this.form.markAsDirty();
                });
        } else if (type === this.splitType.Equally) {
            this.onAmountChange();
        }
    }

    onAmountChange() {
        const amount = this.form.controls.amount.value ?? 0;
        const members = this.$group()?.activeMembers;
        if (members?.length) {
            const share = amount / members.length;
            const userShare: Record<string, number> = {};
            members.forEach((member) => {
                userShare[member.id] = share;
            });

            this.userShare = userShare;
        }
    }

    onAssetClassChange(categoryId: number) {
        const subCategory = this.$group()?.categories.find(
            (category) => category.id === categoryId,
        )?.subCategories[0];
        if (subCategory) {
            this.selectedSubCategory = subCategory;
            this.form.controls.category.setValue(subCategory.name);
        }
    }

    openCategorySheet() {
        this.bottomSheet
            .open(CategorySelectorComponent, {
                data: this.$group()?.categories ?? [],
            })
            .afterDismissed()
            .subscribe((subCategory: SubCategory) => {
                this.selectedSubCategory = subCategory;
                this.form.controls.category.setValue(subCategory.name || "");
                this.form.markAsDirty();
            });
    }

    submit() {
        const {
            id,
            groupId,
            description,
            where,
            amount,
            currentValue,
            expenseDate,
            paidBy,
        } = this.form.getRawValue();
        if (
            !this.form.valid ||
            !groupId ||
            !expenseDate ||
            !paidBy ||
            !description
        ) {
            return;
        }

        const expense = {
            description,
            where,
            amount: +(amount ?? 0),
            ...(this.isInvestment && {
                currentValue:
                    currentValue === null || currentValue === undefined
                        ? null
                        : +currentValue,
            }),
            category: this.selectedSubCategory?.id,
            expenseDate,
            paidBy,
            usersShare: this.userShare,
        } as Expense;

        if (id) {
            this.store.dispatch(ExpenseAction.update({ groupId, id, expense }));
        } else {
            this.store.dispatch(ExpenseAction.add({ groupId, expense }));
        }
    }

    protected delete(): void {
        const { id, groupId } = this.form.value;
        if (id && groupId) {
            this.store.dispatch(ExpenseAction.remove({ groupId, id }));
        }
    }
}
