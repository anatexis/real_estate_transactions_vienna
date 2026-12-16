"""
Explore and plot local real estate transactions.
author: christoph kugler
date: 2022-06-13
"""
import textwrap
from pathlib import Path
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from export_prices import PRIVATE, PUBLIC


#%%


def read_csv(path=None):
    """Use explicit input, the local processed file, or the reduced public table."""
    source = (
        Path(path) if path is not None else (PRIVATE if PRIVATE.is_file() else PUBLIC)
    )
    print(f"Reading data from {source}")
    try:
        df = pd.read_csv(
            source, sep=";", encoding="utf-8", dtype={"Gst.": str}, low_memory=False
        )
    except UnicodeDecodeError:
        df = pd.read_csv(
            source, sep=";", encoding="latin1", dtype={"Gst.": str}, low_memory=False
        )
    if "Erwerbsdatum" in df:
        df["Erwerbsdatum"] = pd.to_datetime(df["Erwerbsdatum"], errors="coerce")
    if "BJ" in df:
        df["BJ"] = pd.to_numeric(df["BJ"], errors="coerce").astype("Int64")
    return df


# %%
def show_specific_columns(df, which_colums):
    """return dataframe with certain columns
    either all columns (which_columns = "all")
    the following columns (which_columns = "predefined")
    'zuordnung', 'BJ', 'Gebäudehöhe', 'KG.Code', 'Erwerbsdatum', 'Strasse', "ON", 'Gst.Fl.',
    'AbbruchkostEU', 'ber_Kaufpreis', 'Bauzins'
    or a user-input list of columns (which_columns = *user input*)
    """
    if which_colums == [["all"]] or (
        which_colums == [["predefined"]] and "Kaufjahr" in df
    ):
        return df
    if which_colums == [["predefined"]]:
        return df[
            [
                "Erwerbsdatum",
                "zuordnung",
                "BJ",
                "Gebäudehöhe",
                "KG.Code",
                "Strasse",
                "ON",
                "Gst.Fl.",
                "AbbruchkostEU",
                "ber_Kaufpreis",
                "Bauzins",
            ]
        ]
    else:
        which_colums = which_colums[0]
        return df[which_colums]


#%%
def sort_by_column(df, column, desc=False):
    """
    Sort a dataframe by a column.
    Default is ascending.
    """
    return df.sort_values(by=column, ascending=not desc)


# %%


def show_certain_KG(df, KG_code, column="KG.Code"):
    """
    Filter rows for a certain KG.
    enter KG code without leading 0 (as shown in output of get_list_of_KG())
    to get a list of all KG codes, run get_list_of_KG()

    """
    df = df[df[column] == KG_code]
    return df


def get_list_of_KG():
    """
    scrape the KG from https://de.wikipedia.org/wiki/Wiener_Katastralgemeinden with BeautifulSoup
    and return a dataframe with the KG code, name, municipal districts, and area.
    """
    import requests
    from bs4 import BeautifulSoup

    url = "https://de.wikipedia.org/wiki/Wiener_Katastralgemeinden"
    r = requests.get(url)
    soup = BeautifulSoup(r.text, "html.parser")
    table = soup.find("table", {"class": "wikitable sortable zebra"})
    df = pd.read_html(str(table))[0]
    df = df.iloc[:, [0, 1, 3, 5]]
    return df


#%%
def describe_column(df, column):
    """
    describe a column of a dataframe
    """
    return df[column].describe()


#%%


def plot_column(df, ycolumn, xcolumn=None):
    """
    plot two column of a dataframe
    one default column: "Erwerbsdatum"
    one user-input column
    """
    if xcolumn is None:
        xcolumn = "Kaufjahr" if "Kaufjahr" in df else "Erwerbsdatum"
    df.plot.scatter(x=xcolumn, y=ycolumn)
    plt.title(f"{ycolumn} vs {xcolumn}")
    if args.output:
        """Save plot to file"""
        plt.savefig(str(Path(args.output)) + "/_" + ycolumn + "_" + xcolumn + ".png")
        print("Plot saved to " + args.output)
    else:
        plt.show()


#%%


def column_correlation(df, column1, column2):
    """
    correlation between two columns of a dataframe
    """
    return df[column1].corr(df[column2])


#%%


def correlation_matrix(df):
    """
    plot correlation matrix of a dataframe
    if filtered by KG.code, remove KG.code column bc then there is only one unique KG.code in the dataframe
    """
    if args.KG:
        df_corr_mat = df.drop(columns=["KG.Code"])
        corr = df_corr_mat.corr()
    else:
        corr = df.corr()

    sns.heatmap(corr, annot=True, mask=corr.isnull())
    plt.title("Correlation Matrix")

    if args.output:
        """Save plot to file"""
        plt.savefig(str(Path(args.output)) + "/correlation_matrix.png")
        print("Plot saved to " + args.output)
    else:
        plt.show()


#%%


def filter_for_address(df, address):
    """
    filter dataframe for address
    """

    df_address = df[
        df["Strasse"].str.contains(address, case=False, na=False, regex=False)
    ]
    return df_address


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(
        formatter_class=argparse.RawDescriptionHelpFormatter,
        description=textwrap.dedent(
            """\
            Explore Vienna property prices. By default the local private CSV takes
            precedence over data/public/kaufpreise.csv. Use -f to select a file.
            Public fields are KG.Code, Gst., Kaufjahr and Kaufpreis EUR.

            Examples
              python explore_re_data.py -f data/public/kaufpreise.csv -r 10
              python explore_re_data.py -f data/sample/beispieldaten.csv -a Mustergasse
              python explore_re_data.py -D "Kaufpreis EUR" -o results/
            """
        ),
    )

    parser.add_argument(
        "--read", action="store_true", help="read in the pricing data file"
    )
    parser.add_argument(
        "--no-read",
        dest="read",
        action="store_false",
        help="""don't read in the pricing data file and
    ignore all options other than -l and -o""",
    )
    parser.set_defaults(read=True)

    parser.add_argument("-f", "--file", type=str, help="path to csv file")
    parser.add_argument(
        "-o",
        "--output",
        type=str,
        help="directory for exported rows, statistics and plots, e.g. results/",
    )
    parser.add_argument(
        "-K",
        "--KG",
        type=int,
        help="""KG code, enter without the leading 0, (use -l to get a list of
                                                        all KG codes)
                                                        If you use -K and -a together the dataframe will be first
                                                        filtered for the KG Code and then for the address""",
    )

    parser.add_argument(
        "-a",
        "--address",
        type=str,
        help="""Enter (part of) an address to filter the dataframe
                                                            for that address. If you use -K and -a together
                                                            the dataframe will be first filterd for the KG Code and
                                                            then for the address""",
    )

    parser.add_argument("-d", "--desc", action="store_true", help="sort descending")

    parser.add_argument(
        "-l",
        "--list",
        action="store_true",
        help="""Prints a list of all KG codes to the screen or to a
                                                                  file if -o is used""",
    )

    parser.add_argument(
        "--show-columns",
        type=str,
        nargs="+",
        action="append",
        help="""columns to be shown, use "all" for all columns, "predefined" for the predefined
                        columns, or a list of columns like "Erwerbsdatum,BJ,KG.Code"
                        """,
    )

    parser.add_argument(
        "-p",
        "--plot",
        type=str,
        nargs="+",
        action="append",
        help="""scatter plot of Y or X Y, defaults to Kaufjahr or Erwerbsdatum on the x-axis """,
    )

    parser.add_argument(
        "-r",
        "--rows",
        type=int,
        help="""how many rows should be shown (= will be printed on your
                        screen! or saved in the output file)""",
    )

    parser.add_argument(
        "--corr-c",
        type=str,
        nargs="+",
        action="append",
        help="Correlation between two columns",
    )

    parser.add_argument(
        "--corr-m",
        action="store_true",
        help='''plot correlation matrix of all columns of the dataframe
                                                            can be messy if there are many columns, use "predefined"''',
    )

    # describing groups which can not be used together
    group1 = parser.add_mutually_exclusive_group()
    group1.add_argument(
        "-s",
        "--sort-column",
        type=str,
        help="""column to sort by (default: ascending, use -d for
                                                                descending)""",
    )
    group1.add_argument("-D", "--describe-column", type=str, help="column to describe")

    args = parser.parse_args()
    if args.output:
        Path(args.output).mkdir(parents=True, exist_ok=True)

    if args.read:  # if read is true, read in and explore the data, plot, etc.

        try:
            df = read_csv(args.file)
        except FileNotFoundError as exc:
            parser.error(str(exc))
        if args.address and "Strasse" not in df:
            parser.error("Address search requires a full local or synthetic CSV.")
        requested = [args.sort_column, args.describe_column]
        for option in (args.show_columns, args.plot, args.corr_c):
            if option:
                requested.extend(option[0])
        for column in requested:
            if column and column not in ("all", "predefined") and column not in df:
                parser.error(f"Column {column!r} is missing from this CSV.")

        if args.KG:
            df = show_certain_KG(df, args.KG)

        if args.address:
            df = filter_for_address(df, args.address)

        if args.show_columns:
            df = show_specific_columns(df, args.show_columns)

        if not args.desc:
            args.desc = False  # default is ascending

        if args.sort_column:
            if args.desc:
                print(f"Sorting by '{args.sort_column}' descending\n")
            else:
                print(f"Sorting by '{args.sort_column}' ascending\n")
            df = sort_by_column(df, args.sort_column, args.desc)

        if args.describe_column:
            pd.set_option("display.float_format", lambda x: "%.2f" % x)
            desc_df = describe_column(df, args.describe_column)
            if args.output:
                file_path = Path(
                    args.output + "/description_of_" + args.describe_column + ".csv"
                )
                desc_df.to_csv(file_path)
                print(
                    "The data has been saved to: "
                    + str(file_path.parent)
                    + ' as "'
                    + str(file_path.name)
                    + '"\n'
                )
            else:
                print(desc_df)
                print("\n")

        if args.rows:
            pd.set_option("display.max_rows", args.rows)
            df = df.head(args.rows)

        if args.plot:
            if len(args.plot[0]) == 1:
                plot_column(df, args.plot[0][0])
            elif len(args.plot[0]) == 2:
                plot_column(df, args.plot[0][1], args.plot[0][0])
            else:
                print("Error: wrong number of arguments for --plot\n")

        if args.output:
            file_path = Path(args.output + "/exported_df.csv")
            df.to_csv(file_path, index=False)
            print(
                "The data has been saved to: "
                + str(file_path.parent)
                + ' as "'
                + str(file_path.name)
                + '"\n'
            )
        else:
            print(df)
            print("\n")

        if args.corr_c:
            if len(args.corr_c[0]) == 2:
                try:
                    print(
                        f" The standard correlation coefficient of {args.corr_c[0][0]} and {args.corr_c[0][1]} is "
                        f"{column_correlation(df, args.corr_c[0][0], args.corr_c[0][1])}\n"
                    )
                except:
                    print(
                        "Error: wrong column type for --corr-c (only numeric columns are supported)\n"
                    )
            else:
                print("Error: wrong number of arguments for --corr-c\n")

        if args.corr_m:
            correlation_matrix(df)

    else:  # if args.read is False (--no-read)
        print("No pricing data read in")

        if args.list:
            KG_list = get_list_of_KG()
            if args.output:
                KG_list.to_csv(Path(args.output) / "list_of_KG_codes.csv")
                print(
                    "The KG data has been saved to: "
                    + str(Path(args.output) / "list_of_KG_codes.csv")
                )
            else:
                pd.set_option("display.max_rows", None)
                print(KG_list)
                pd.set_option("display.max_rows", 10)
